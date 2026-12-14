import type { Metadata } from "next";
import { AllocationDeviationPanel } from "@/components/allocation-deviation-panel";
import { PageHeader, SchemaNotice } from "@/components/chrome";
import { MacroPanel } from "@/components/macro-panel";
import { OverviewDashboard } from "@/components/overview/overview-dashboard";
import { RefreshPricesButton } from "@/components/refresh-prices-button";
import { deviationsForSnapshot } from "@/lib/finance/allocation-alerts";
import { historyCaption, performanceSeries, sincePriorClose } from "@/lib/finance/book-history";
import { deferAllocationDeviationAlerts, deferBookClose } from "@/lib/finance/defer-writes";
import { todayKey } from "@/lib/finance/holding-growth";
import { presentMacro } from "@/lib/finance/macro/present";
import { basketFromAssets, loadBook, readActiveAlerts, readRows } from "@/lib/finance/queries";
import { readPortfolioTotals } from "@/lib/finance/snapshots";
import type { Allocation, MacroIndicatorRow, Transaction } from "@/lib/finance/types";
import { liveOverviewSource } from "@/lib/overview/live";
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
  const macroPromise = readRows<Pick<MacroIndicatorRow, "indicator" | "value" | "date" | "source">>(
    supabase.from("macro_indicators").select("indicator,value,date,source").order("date", { ascending: false }),
    "db.macro_indicators",
  );
  const historyPromise = preview
    ? Promise.resolve(null)
    : sessionPromise.then((session) => readPortfolioTotals(supabase, session.userId));

  const [session, access, book, transactions, alerts, macroRows, history] = await perfSpan("overview.parallel_data", () => Promise.all([
    sessionPromise,
    accessPromise,
    bookPromise,
    transactionsPromise,
    alertsPromise,
    macroPromise,
    historyPromise,
  ]));

  if (!book.ok && !preview) return <SchemaNotice missing={book.missingSchema} />;

  const allocationRows = book.ok
    ? { ok: true as const, data: book.data.allocations }
    : await readRows<Allocation>(supabase.from("allocations").select("*"));
  const basket = book.ok
    ? await perfSpan("calc.basketFromAssets", () => basketFromAssets(book.data.assets, book.data.prices))
    : null;
  const userId = preview ? null : session.userId;
  const deviations = book.ok && allocationRows.ok
    ? await perfSpan("calc.deviationsForSnapshot", () => deviationsForSnapshot(book.data.snapshot, allocationRows.data))
    : [];
  const canSync = book.ok && allocationRows.ok && Boolean(userId);
  const alertsSchemaMissing = !alerts.ok && alerts.missingSchema;
  const stored = userId && basket && basket.rows.length > 0 ? history : null;
  if (canSync && userId && access && !alertsSchemaMissing) {
    deferAllocationDeviationAlerts(access, userId, deviations);
  }
  if (stored && !stored.missingSchema && userId && basket && access) {
    deferBookClose(access, userId, basket);
  }
  const saveState = canSync && alertsSchemaMissing ? "missing" : "saved";
  const macro = macroRows.ok ? presentMacro(macroRows.data) : null;
  const snapshot = book.ok ? book.data.snapshot : null;
  const emptyBook =
    snapshot != null &&
    transactions.ok &&
    snapshot.holdings.length === 0 &&
    transactions.data.length === 0;
  const symbols = new Map((snapshot?.holdings ?? []).map((holding) => [holding.id, holding.symbol]));
  const today = todayKey();
  const liveTotal = basket ? basket.totalValue : snapshot ? snapshot.totalValue : 0;
  const move = stored ? sincePriorClose(stored.totals, today, liveTotal) : null;
  const series = stored ? performanceSeries(stored.totals, today, liveTotal) : [];
  const seriesCaption = stored
    ? historyCaption(series.length, stored.missingSchema)
    : "هنوز ارزش شبانه‌ای ثبت نشده است.";
  const source =
    preview || emptyBook || !snapshot
      ? sampleOverviewSource(preview ? "preview" : "empty")
      : liveOverviewSource({
          totalValue: snapshot.totalValue,
          holdingsCount: snapshot.holdings.length,
          totalAbsolute: basket ? basket.totalAbsolute : null,
          totalPercent: basket ? basket.totalPercent : null,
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
      <PageHeader
        title="نمای کلی"
        description="ارزش دفتر از آخرین قیمت ثبت‌شده حساب می‌شود. سود امروز وقتی قیمت دیروز موجود باشد نشان داده می‌شود."
        action={<RefreshPricesButton returnTo="/" />}
      />
      <OverviewDashboard view={view} />
      <div className={view.sample ? "mt-8" : "mt-4"}>
        {view.sample ? (
          <p className="mb-3 text-xs text-muted-foreground">وضعیت واقعی دفتر، جدا از اعداد نمونه بالا</p>
        ) : null}
        <AllocationDeviationPanel
          deviations={deviations}
          ready={allocationRows.ok}
          saveState={saveState}
        />
      </div>
      <div className="mt-4">
        <MacroPanel
          cards={macro?.cards ?? []}
          empty={macro?.empty ?? false}
          schemaIssue={macroRows.ok ? null : macroRows.missingSchema}
        />
      </div>
    </div>
  );
}
