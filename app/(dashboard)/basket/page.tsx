import type { Metadata } from "next";
import { BasketBoard } from "@/components/basket/basket-board";
import { WealthSummaryPanel } from "@/components/wealth-summary";
import { PersonalWealthItems } from "@/components/personal-wealth-items";
import { RebuildHistoryButton } from "@/components/basket/rebuild-history-button";
import { Notice, PageHeader, SchemaNotice, errorMessage } from "@/components/chrome";
import { presentBasket, presentMarks } from "@/lib/finance/basket-view";
import { deferBookClose } from "@/lib/finance/defer-writes";
import { loadBasket, loadLivePrices, loadPersonalWealth } from "@/lib/finance/queries";
import { summarizeWealth } from "@/lib/finance/wealth";
import { captureUserAccess } from "@/lib/supabase/background";
import { requireSession } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { perfNow, perfSince, perfSpan } from "@/lib/perf/temporary";

export const metadata: Metadata = { title: "سبد دارایی" };

export default async function BasketPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const prepStarted = perfNow();
  const sessionPromise = requireSession();
  const accessPromise = captureUserAccess(supabase);
  const basketPromise = perfSpan("basket.loadBasket", () => loadBasket(supabase));
  const personalPromise = loadPersonalWealth(supabase);

  const [session, access, basket, personal] = await perfSpan("basket.parallel_data", () => Promise.all([
    sessionPromise,
    accessPromise,
    basketPromise,
    personalPromise,
  ]));

  if (!basket.ok) return <SchemaNotice missing={basket.missingSchema} />;

  const view = await perfSpan("calc.presentBasket", () => presentBasket(basket.data));
  const wealth = summarizeWealth(basket.data.rows, personal.ok ? personal.data : null);
  const investmentView = presentBasket(wealth.investments);
  const markPrices = basket.pricesReady
    ? basket.prices
    : await perfSpan("basket.loadLivePrices", () => loadLivePrices(supabase));
  const marks = await perfSpan("calc.presentMarks", () => presentMarks(markPrices));
  if (!basket.hasExcludedLoans && basket.data.rows.length > 0 && access) {
    deferBookClose(access, session.userId, basket.data);
  }
  await perfSince("basket.page_component_until_return", prepStarted);

  return (
    <div>
      <PageHeader
        title="سبد دارایی"
      />
      <Notice message={errorMessage(params.error)} />
      <WealthSummaryPanel summary={wealth} />
      <PersonalWealthItems items={personal.ok ? personal.data : null} />
      <BasketBoard
        key={view.rows.map((row) => `${row.id}:${row.values.quantity}:${row.values.avg_buy_price}`).join("|")}
        marks={marks}
        rows={view.rows}
        totalValue={view.totalValue}
        totalAbsolute={wealth.investmentProfitComplete ? investmentView.totalAbsolute : "—"}
        totalPercent={wealth.investmentProfitComplete ? investmentView.totalPercent : "—"}
        totalTone={wealth.investmentProfitComplete ? investmentView.totalTone : "empty"}
      />
      <div className="mt-4">
        <details className="surface-card p-4 sm:p-5">
          <summary className="cursor-pointer font-semibold">ابزار پیشرفتهٔ تاریخچه صورت‌ها</summary>
          <div className="mt-3">
          <RebuildHistoryButton />
          </div>
        </details>
      </div>
    </div>
  );
}
