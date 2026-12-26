import type { Metadata } from "next";
import { EmptyState, Notice, PageHeader, Panel, SchemaNotice, SubmitButton, errorMessage } from "@/components/chrome";
import { FisManualForm } from "@/components/fis-manual-form";
import { captureReport, createWeeklyReport } from "@/app/(dashboard)/reports/actions";
import { parseStoredSheet, type ManualSheet } from "@/lib/finance/fis-manual";
import { loadBasket, loadStockFundamentals, readRows } from "@/lib/finance/queries";
import { summarizeReport } from "@/lib/finance/report-list";
import type { Report } from "@/lib/finance/types";
import { createClient } from "@/lib/supabase/server";
import { perfNow, perfSince, perfSpan } from "@/lib/perf/temporary";
import { SavedReportsList } from "@/components/reports/saved-reports-list";
import { InfoTip } from "@/components/info-tip";

const REPORT_PAGE_SIZE = 30;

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
    readRows<Report>(supabase.from("reports").select("*").order("created_at", { ascending: false }).range(0, REPORT_PAGE_SIZE - 1), "db.reports"),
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
    ? reports.data.map(summarizeReport)
    : []);
  await perfSince("reports.page_component_until_return", prepStarted);

  return (
    <div>
      <PageHeader
        title="گزارش‌ها"
      />
      <Notice message={errorMessage(params.error)} />
      {!reports.ok ? (
        <SchemaNotice missing={reports.missingSchema} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(19rem,.85fr)]">
          <div className="grid gap-6">
            <Panel title="ساخت گزارش">
              <div className="mb-4"><InfoTip text="گزارش دوره‌ای سبد را ذخیره کن یا یک تصویر لحظه‌ای از دفتر بگیر." /></div>
              <div className="rounded-xl border border-primary/15 bg-secondary/60 p-3 text-sm leading-6 text-secondary-foreground">گزارش‌ها برای مرور تصمیم‌ها ذخیره می‌شوند؛ هیچ پیشنهادی به‌صورت خودکار وارد دفتر نمی‌شود.</div>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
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
            <details className="surface-card p-4 sm:p-5">
              <summary className="cursor-pointer font-semibold">تحلیل بنیادی و داده‌های دستی پیشرفته</summary>
              <div className="mb-4 mt-3"><InfoTip text="یک نماد را انتخاب کن و داده‌های بنیادی و فرم دستی را بررسی کن." /></div>
              <FisManualForm stocks={stocks} sheets={sheets} />
            </details>
          </div>
          <Panel title="گزارش‌های ذخیره‌شده">
            {reports.data.length === 0 ? (
              <EmptyState>گزارشی ذخیره نشده است.</EmptyState>
            ) : (
              <SavedReportsList items={parsedReports} hasMore={parsedReports.length === REPORT_PAGE_SIZE} nextOffset={parsedReports.length} />
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
