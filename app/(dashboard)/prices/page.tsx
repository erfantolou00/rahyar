import type { Metadata } from "next";
import { Field, Notice, PageHeader, Panel, SchemaNotice, SubmitButton, errorMessage } from "@/components/chrome";
import { PriceFeedsDialog } from "@/components/price-feeds-dialog";
import { PricesBrowser } from "@/components/prices-browser";
import { PricesMarketBoard } from "@/components/prices-market-board";
import { RefreshPricesButton } from "@/components/refresh-prices-button";
import Link from "next/link";
import { createPrice } from "@/app/(dashboard)/prices/actions";
import { formatDollar, formatNumber, formatTimestamp, toNumber } from "@/lib/finance/format";
import { btcInUsdt } from "@/lib/finance/prices/btc";
import { loadPriceFeeds } from "@/lib/finance/prices/feed-store";
import { loadPricePage, parsePriceListQuery } from "@/lib/finance/prices/list";
import type { Price, PriceDay } from "@/lib/finance/types";
import { assetTypeLabels } from "@/lib/finance/labels";
import { assetTypes } from "@/lib/finance/types";
import { getAuthorizedSession } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "قیمت‌ها" };

export default async function PricesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; q?: string; page?: string; history?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const session = await getAuthorizedSession();
  const feeds = session
    ? await loadPriceFeeds(session.supabase, session.userId)
    : { feeds: [], missingSchema: false };
  const query = parsePriceListQuery(params.q, params.page);
  const showHistory = params.history === "1";
  const [latestResult, daysResult, prices] = await Promise.all([
    supabase.from("latest_prices").select("*").eq("user_id", session?.userId ?? ""),
    supabase.from("price_days").select("*").eq("user_id", session?.userId ?? "").order("day", { ascending: false }).limit(200),
    showHistory ? loadPricePage(supabase, query) : Promise.resolve(null),
  ]);
  const latestPrices = (latestResult.data ?? []) as Price[];
  const dailyPrices = (daysResult.data ?? []) as PriceDay[];
  const usdRial = latestPrices.find((row) => row.symbol.toUpperCase() === "USD");

  return (
    <div>
      <PageHeader
        title="قیمت‌ها"
        description="هر قیمت متعلق به همین حساب است. آخرین قیمت هر نماد در ارزش دفتر استفاده می‌شود. اگر قیمت‌ها کهنه باشند، بعد از نمایش صفحه در پس‌زمینه تازه می‌شوند."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <PriceFeedsDialog feeds={feeds.feeds} schemaMissing={feeds.missingSchema} />
            <RefreshPricesButton returnTo="/prices" />
          </div>
        }
      />
      <Notice message={errorMessage(params.error)} />
      {latestResult.error ? <Notice message="قیمت‌های بازار از پایگاه خوانده نشدند." /> : null}
      {!latestResult.error && daysResult.error ? <Notice message="درصد تغییر روزانه برای بعضی نمادها در دسترس نیست." /> : null}
      <div className="grid gap-4">
        <PricesMarketBoard prices={latestPrices} days={dailyPrices} usdRial={usdRial ? toNumber(usdRial.price) : null} />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3">
          <div>
            <p className="text-sm font-semibold">آرشیو قیمت‌ها</p>
            <p className="mt-1 text-xs text-muted-foreground">ثبت‌های قبلی و قیمت‌های دستی فقط در صورت نیاز بارگیری می‌شوند.</p>
          </div>
          <Link href={showHistory ? "/prices" : "/prices?history=1"} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold transition hover:bg-muted">
            {showHistory ? "پنهان‌کردن آرشیو" : "نمایش آرشیو قیمت‌ها"}
          </Link>
        </div>
        {showHistory ? !prices?.ok ? (
          <SchemaNotice missing={Boolean(prices?.missingSchema)} />
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <Panel title="آخرین ثبت‌ها">
            <PricesBrowser
              needle={query.needle}
              page={prices.page}
              pageCount={prices.pageCount}
              total={prices.total}
              rows={prices.rows.map((row) => {
                const raw = toNumber(row.price);
                  const shown = shownPrice(row.symbol, raw, prices.usd);
                return {
                  id: row.id,
                  timeLabel: formatTimestamp(row.timestamp),
                  timeValue: new Date(row.timestamp).getTime(),
                  typeLabel: assetTypeLabels[row.asset_type],
                  symbol: row.symbol,
                  priceLabel: row.symbol === "BTC" && shown != null ? formatDollar(shown) : formatNumber(shown ?? raw),
                  priceValue: shown ?? raw,
                  source: row.source,
                };
              })}
            />
            </Panel>
            <Panel title="قیمت جدید">
            <form action={createPrice} className="grid gap-3">
              <Field label="نوع">
                <select name="asset_type" required className="field-input">
                  {assetTypes.map((type) => (
                    <option key={type} value={type}>
                      {assetTypeLabels[type]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="نماد">
                <input name="symbol" required maxLength={32} dir="ltr" className="field-input text-left" />
              </Field>
              <Field label="قیمت">
                <input name="price" required inputMode="decimal" dir="ltr" className="field-input text-left" />
              </Field>
              <Field label="منبع">
                <input name="source" defaultValue="دستی" maxLength={80} className="field-input" />
              </Field>
              <SubmitButton>ثبت قیمت</SubmitButton>
            </form>
            </Panel>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function shownPrice(symbol: string, raw: number, usdRial: number | null): number | null {
  if (symbol !== "BTC") return raw;
  return btcInUsdt(raw, usdRial);
}
