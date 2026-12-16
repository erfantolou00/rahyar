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
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(19rem,.85fr)]">
          <div className="grid gap-5">
            <Panel title="ساخت گزارش">
              <p className="mb-4 text-sm leading-7 text-muted-foreground">گزارش دوره‌ای سبد را ذخیره کن یا یک تصویر لحظه‌ای از دفتر بگیر.</p>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <form action={createWeeklyReport}>
                  <SubmitButton>ساخت گزارش هفتگی</SubmitButton>
                </form>
                <form action={captureReport}>
                  <button
                    type="submit"
                    className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-card px-4 text-sm font-medium transition hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-auto"
                  >
                    ساخت گزارش لحظه‌ای
                  </button>
                </form>
              </div>
            </Panel>
            <Panel title="تحلیل بنیادی">
              <p className="mb-4 text-sm leading-7 text-muted-foreground">یک نماد را انتخاب کن و داده‌های بنیادی و فرم دستی را بررسی کن.</p>
              <FisManualForm stocks={stocks} sheets={sheets} />
            </Panel>
          </div>
          <Panel title="گزارش‌های ذخیره‌شده">
            {reports.data.length === 0 ? (
              <EmptyState>گزارشی ذخیره نشده است.</EmptyState>
            ) : (
              <ul className="grid gap-3">
                {parsedReports.map(({ report, weekly, fis }) => (
                  <li key={report.id}>
                    <Link
                      href={`/reports/${report.id}`}
                      className="block min-w-0 rounded-2xl border border-line bg-background/70 p-4 transition hover:border-primary/35 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-semibold">
                        <span>{reportTypeLabels[report.type]}</span>
                        <time className="numeric text-xs font-normal text-muted-foreground" dateTime={report.created_at}>
                          {formatTimestamp(report.created_at)}
                        </time>
                      </p>
                      {weekly ? (
                        <p className="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-sm leading-6 text-muted-foreground">
                          <span>ارزش <span className="numeric">{formatMoney(weekly.portfolio.total_value)}</span></span>
                          <span className="numeric">{formatWeekChange(weekly.portfolio.change_value, weekly.portfolio.change_percent)}</span>
                          <span><span className="numeric">{formatNumber(weekly.alerts.length, 0)}</span> هشدار</span>
                        </p>
                      ) : fis ? (
                        <p className="mt-3 text-sm text-muted-foreground">
                          ارزیابی <span className="numeric">{formatNumber(fis.stocks.length, 0)}</span> سهم
                        </p>
                      ) : (
                        <p className="mt-3 text-sm text-muted-foreground">تصویر ذخیره‌شده دفتر</p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
