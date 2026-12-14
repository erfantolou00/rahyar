import type { Metadata } from "next";
import { BasketBoard } from "@/components/basket/basket-board";
import { LedgerPanel } from "@/components/basket/ledger-panel";
import { RebuildHistoryButton } from "@/components/basket/rebuild-history-button";
import { Notice, Panel, SchemaNotice, errorMessage } from "@/components/chrome";
import { presentBasket, presentClassWeights, presentMarks } from "@/lib/finance/basket-view";
import { deferBookClose } from "@/lib/finance/defer-writes";
import { toNumber } from "@/lib/finance/format";
import { loadBasket, loadLedger, loadLivePrices } from "@/lib/finance/queries";
import { decorateSlices } from "@/lib/overview/view";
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
  const ledgerPromise = perfSpan("basket.loadLedger", () => loadLedger(supabase));

  const [session, access, basket, ledger] = await perfSpan("basket.parallel_data", () => Promise.all([
    sessionPromise,
    accessPromise,
    basketPromise,
    ledgerPromise,
  ]));

  if (!basket.ok) return <SchemaNotice missing={basket.missingSchema} />;

  const view = await perfSpan("calc.presentBasket", () => presentBasket(basket.data));
  const markPrices = basket.pricesReady
    ? basket.prices
    : await perfSpan("basket.loadLivePrices", () => loadLivePrices(supabase));
  const marks = await perfSpan("calc.presentMarks", () => presentMarks(markPrices));
  if (basket.data.rows.length > 0 && access) {
    deferBookClose(access, session.userId, basket.data);
  }
  await perfSince("basket.page_component_until_return", prepStarted);

  return (
    <div>
      <Notice message={errorMessage(params.error)} />
      <BasketBoard
        key={view.rows.map((row) => `${row.id}:${row.values.quantity}:${row.values.avg_buy_price}`).join("|")}
        marks={marks}
        rows={view.rows}
        slices={decorateSlices(presentClassWeights(basket.data))}
        totalValue={view.totalValue}
        totalAbsolute={view.totalAbsolute}
        totalPercent={view.totalPercent}
        totalTone={view.totalTone}
      />
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <LedgerPanel
          ready={ledger.ready}
          accounts={ledger.accounts.map((account) => ({
            id: account.id,
            name: account.name,
            kind: account.kind,
            currency: account.currency,
          }))}
          positions={ledger.positions.map((position) => ({
            accountId: position.account_id,
            assetId: position.asset_id,
            name: basket.data.rows.find((row) => row.id === position.asset_id)?.name ?? "",
            quantity: toNumber(position.quantity),
          }))}
          holdings={basket.data.rows.map((row) => ({
            id: row.id,
            name: row.name,
            currency: row.priceUnit === "usd" ? "usd" : "rial",
          }))}
        />
        <Panel title="تاریخچه صورت‌ها">
          <RebuildHistoryButton />
        </Panel>
      </div>
    </div>
  );
}
