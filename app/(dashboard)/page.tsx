import { Suspense } from "react";
import type { Metadata } from "next";
import { AllocationDeviationPanel } from "@/components/allocation-deviation-panel";
import { SchemaNotice } from "@/components/chrome";
import { OverviewDashboard } from "@/components/overview/overview-dashboard";
import { OverviewMacroSection } from "@/components/overview/overview-macro-section";
import { WealthSummaryPanel } from "@/components/wealth-summary";
import { RefreshPricesButton } from "@/components/refresh-prices-button";
import { deviationsForSnapshot } from "@/lib/finance/allocation-alerts";
import { historyCaption, performanceSeries, sincePriorClose } from "@/lib/finance/book-history";
import { deferAllocationDeviationAlerts, deferBookClose } from "@/lib/finance/defer-writes";
import { todayKey } from "@/lib/finance/holding-growth";
import { basketFromAssets, loadBook, loadPersonalWealth, readActiveAlerts, readRows } from "@/lib/finance/queries";
import { readPortfolioTotals } from "@/lib/finance/snapshots";
import type { Allocation, Transaction } from "@/lib/finance/types";
import { liveOverviewSource } from "@/lib/overview/live";
import { summarizeWealth } from "@/lib/finance/wealth";
import { sampleOverviewSource } from "@/lib/overview/sample";
import { buildOverviewView } from "@/lib/overview/view";
import { captureUserAccess } from "@/lib/supabase/background";
import { requireSession } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { perfNow, perfSince, perfSpan } from "@/lib/perf/temporary";

export const metadata: Metadata = { title: "نمای کلی" };

export default async function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const params = await searchParams;
  const preview = params.preview === "1";
  const supabase = await createClient();
  const prepStarted = perfNow();
  const sessionPromise = requireSession();
  const accessPromise = preview ? Promise.resolve(null) : captureUserAccess(supabase);
  const bookPromise = perfSpan("overview.loadBook", () => loadBook(supabase));
  const transactionsPromise = readRows<Transaction>(
    supabase.from("transactions").select("*").order("date", { ascending: false }).limit(5),
    "db.transactions.recent",
  );
  const alertsPromise = readActiveAlerts(supabase);
  const personalPromise = loadPersonalWealth(supabase);
  const historyPromise = preview
    ? Promise.resolve(null)
    : sessionPromise.then((session) => readPortfolioTotals(supabase, session.userId));

  const [session, access, book, transactions, alerts, history, personal] = await perfSpan("overview.parallel_data", () => Promise.all([
    sessionPromise,
    accessPromise,
    bookPromise,
    transactionsPromise,
    alertsPromise,
    historyPromise,
    personalPromise,
  ]));

  if (!book.ok && !preview) return <SchemaNotice missing={book.missingSchema} />;

  const allocationRows = book.ok
    ? { ok: true as const, data: book.data.allocations }
    : await readRows<Allocation>(supabase.from("allocations").select("*"));
  const basket = book.ok
    ? await perfSpan("calc.basketFromAssets", () => basketFromAssets(book.data.assets, book.data.prices))
    : null;
  const wealth = basket ? summarizeWealth(basket.rows, personal.ok ? personal.data : null) : null;
  const suspendedLoans = book.ok && book.data.hasExcludedLoans;
  const displayBasket = basket;
  const displaySnapshot = book.ok ? book.data.snapshot : null;
  const userId = preview ? null : session.userId;
  const deviations = displaySnapshot && allocationRows.ok
    ? await perfSpan("calc.deviationsForSnapshot", () => deviationsForSnapshot(displaySnapshot, allocationRows.data.filter((allocation) => allocation.asset_type !== "loan")))
    : [];
  const canSync = book.ok && allocationRows.ok && Boolean(userId);
  const alertsSchemaMissing = !alerts.ok && alerts.missingSchema;
  const stored = userId && basket && basket.rows.length > 0 ? history : null;
  if (canSync && userId && access && !alertsSchemaMissing) {
    deferAllocationDeviationAlerts(access, userId, deviations);
  }
  if (!suspendedLoans && stored && !stored.missingSchema && userId && basket && access) {
    deferBookClose(access, userId, basket);
  }
  const saveState = canSync && alertsSchemaMissing ? "missing" : "saved";
  const snapshot = displaySnapshot;
  const emptyBook =
    snapshot != null &&
    transactions.ok &&
    book.ok && book.data.assets.length === 0 &&
    transactions.data.length === 0 &&
    personal.ok && personal.data.length === 0;
  const symbols = new Map((snapshot?.holdings ?? []).map((holding) => [holding.id, holding.symbol]));
  const today = todayKey();
  const liveTotal = displayBasket ? displayBasket.totalValue : snapshot ? snapshot.totalValue : 0;
  const comparableHistory = suspendedLoans ? null : stored;
  const move = comparableHistory ? sincePriorClose(comparableHistory.totals, today, liveTotal) : null;
  const series = comparableHistory ? performanceSeries(comparableHistory.totals, today, liveTotal) : [];
  const seriesCaption = suspendedLoans
    ? "تاریخچهٔ قبلی با محدودهٔ فعلی دارایی‌ها قابل مقایسه نیست."
    : stored
    ? historyCaption(series.length, stored.missingSchema)
    : "هنوز ارزش شبانه‌ای ثبت نشده است.";
  const source =
    preview || emptyBook || !snapshot
      ? sampleOverviewSource(preview ? "preview" : "empty")
      : liveOverviewSource({
          totalValue: snapshot.totalValue,
          holdingsCount: snapshot.holdings.length,
          totalAbsolute: wealth?.investmentProfitComplete ? wealth.investments.totalAbsolute : null,
          totalPercent: wealth?.investmentProfitComplete ? wealth.investments.totalPercent : null,
          todayAbsolute: move?.absolute ?? null,
          todayPercent: move?.percent ?? null,
          series: series.map((point) => ({ at: point.day, value: point.value })),
          seriesCaption,
          byType: snapshot.byType,
          alerts: alerts.ok ? alerts.data : null,
          transactions: transactions.ok ? transactions.data : null,
          symbols,
        });
  const view = await perfSpan("calc.buildOverviewView", () => buildOverviewView(source));
  await perfSince("overview.page_component_until_return", prepStarted);

  return (
    <div>
      <div className="mb-4 flex justify-start">
        <RefreshPricesButton returnTo="/" />
      </div>
      {!view.sample && wealth ? <WealthSummaryPanel summary={wealth} /> : null}
      <OverviewDashboard view={view} />
      <div className={view.sample ? "mt-8" : "mt-4"}>
        <AllocationDeviationPanel
          deviations={deviations}
          ready={allocationRows.ok}
          saveState={saveState}
        />
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-semibold text-muted-foreground">اطلاعات کلان</summary>
        <div className="mt-3">
        <Suspense fallback={<MacroSectionFallback />}>
          <OverviewMacroSection />
        </Suspense>
        </div>
      </details>
    </div>
  );
}

function MacroSectionFallback() {
  return (
    <section
      aria-busy="true"
      aria-label="در حال دریافت داده‌های کلان"
      className="surface-card overflow-hidden"
    >
      <h2 className="mb-4 text-base font-semibold">ماکرو</h2>
      <p className="text-sm leading-7 text-muted-foreground">در حال دریافت داده‌های کلان…</p>
    </section>
  );
}
