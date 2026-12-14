import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, Notice, PageHeader, Panel, SchemaNotice, SubmitButton, errorMessage } from "@/components/chrome";
import { FisManualForm } from "@/components/fis-manual-form";
import { captureReport, createWeeklyReport } from "@/app/(dashboard)/reports/actions";
import { parseStoredSheet, type ManualSheet } from "@/lib/finance/fis-manual";
import { formatMoney, formatNumber, formatTimestamp } from "@/lib/finance/format";
import { reportTypeLabels } from "@/lib/finance/labels";
import { loadBasket, loadStockFundamentals, readRows } from "@/lib/finance/queries";
import { parseFisContent } from "@/lib/finance/publish-fis";
import type { Report } from "@/lib/finance/types";
import { formatWeekChange, parseWeeklyContent } from "@/lib/finance/weekly";
import { createClient } from "@/lib/supabase/server";
import { perfNow, perfSince, perfSpan } from "@/lib/perf/temporary";

export const metadata: Metadata = { title: "گزارش‌ها" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const prepStarted = perfNow();
  const [reports, basket, fundamentals] = await perfSpan("reports.parallel_data", () => Promise.all([
    readRows<Report>(supabase.from("reports").select("*").order("created_at", { ascending: false }), "db.reports"),
    perfSpan("reports.loadBasket", () => loadBasket(supabase)),
    perfSpan("db.stock_fundamentals", () => loadStockFundamentals(supabase),
      (result) => ({ rowCount: result.ok ? result.data.length : 0, status: result.ok ? "ok" : "error" })),
  ]));
  const stocks = await perfSpan("calc.reports.stockList", () => basket.ok
    ? basket.data.rows
        .filter((row) => row.type === "stock")
        .map((row) => ({
          symbol: row.name,
          price: row.currentPrice,
        }))
    : []);
  const sheets: Record<string, ManualSheet> = {};
  await perfSpan("calc.reports.manualSheetParsing", () => {
    if (fundamentals.ok) {
      for (const row of fundamentals.data) {
        const sheet = parseStoredSheet(row.manual_sheet);
        if (sheet) sheets[row.symbol] = sheet;
      }
    }
  });
  const parsedReports = await perfSpan("calc.reports.contentParsing", () => reports.ok
    ? reports.data.map((report) => ({ report, weekly: parseWeeklyContent(report.content), fis: parseFisContent(report.content) }))
    : []);
  await perfSince("reports.page_component_until_return", prepStarted);

  return (
    <div>
      <PageHeader
        title="گزارش‌ها"
        description="گزارش هفتگی عددهای سبد، سود و زیان، هشدارها و وزن طبقات را ذخیره می‌کند. خلاصه همان گزارش از بله و اعلان مرورگر فرستاده می‌شود، اگر قبلاً وصل شده باشند."
      />
      <Notice message={errorMessage(params.error)} />
      {!reports.ok ? (
        <SchemaNotice missing={reports.missingSchema} />
      ) : (
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            <form action={createWeeklyReport}>
              <SubmitButton>ساخت گزارش هفتگی</SubmitButton>
            </form>
            <form action={captureReport}>
              <button
                type="submit"
                className="rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium hover:bg-accent-soft"
              >
                ساخت گزارش لحظه‌ای
              </button>
            </form>
          </div>
          <FisManualForm stocks={stocks} sheets={sheets} />
          {reports.data.length === 0 ? (
            <Panel>
              <EmptyState>گزارشی ذخیره نشده است.</EmptyState>
            </Panel>
          ) : (
            <ul className="grid gap-3">
            {parsedReports.map(({ report, weekly, fis }) => {
                return (
                  <li key={report.id}>
                    <Link
                      href={`/reports/${report.id}`}
                      className="block rounded-2xl border border-line bg-card p-4 shadow-sm hover:bg-accent-soft"
                    >
                      <p className="font-medium">
                        {reportTypeLabels[report.type]}
                        <span className="numeric text-muted-foreground"> · {formatTimestamp(report.created_at)}</span>
                      </p>
                      {weekly ? (
                        <p className="mt-2 text-sm text-muted-foreground">
                          ارزش <span className="numeric">{formatMoney(weekly.portfolio.total_value)}</span>
                          {" · "}
                          <span className="numeric">
                            {formatWeekChange(weekly.portfolio.change_value, weekly.portfolio.change_percent)}
                          </span>
                          {" · "}
                          <span className="numeric">{formatNumber(weekly.alerts.length, 0)}</span>
                          {" هشدار"}
                        </p>
                      ) : fis ? (
                        <p className="mt-2 text-sm text-muted-foreground">
                          ارزیابی <span className="numeric">{formatNumber(fis.stocks.length, 0)}</span>
                          {" سهم"}
                        </p>
                      ) : (
                        <p className="mt-2 text-sm text-muted-foreground">تصویر ذخیره‌شده دفتر</p>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
