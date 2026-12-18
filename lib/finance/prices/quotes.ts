import { btcInUsdt } from "@/lib/finance/prices/btc";
import { fetchWithFallback } from "@/lib/finance/prices/fetch-with-fallback";
import { liveSymbols, type LiveSymbol } from "@/lib/finance/prices/match";
import { fetchText, scrapeTgjuProfile, tgjuPrice } from "@/lib/finance/prices/tgju";
import { MarketShapeError, parseMarketJson } from "@/lib/finance/prices/shape-error";
import type { AssetType } from "@/lib/finance/types";

export type MarketQuote = {
  symbol: LiveSymbol;
  assetType: AssetType;
  price: number;
  source: string;
  fetchedAt: string;
};

const dollarPage = "https://www.tgju.org/profile/price_dollar_rl";
const goldPage = "https://www.tgju.org/profile/geram18";
const bitcoinPage = "https://www.tgju.org/profile/crypto-bitcoin-irr";
const indexPage = "https://www.tgju.org/profile/gc30";
const coinFeeds = {
  EMAMI: { key: "sekee", page: "https://www.tgju.org/profile/sekee" },
  BAHAR: { key: "sekeb", page: "https://www.tgju.org/profile/sekeb" },
  NIM: { key: "nim", page: "https://www.tgju.org/profile/nim" },
  ROB: { key: "rob", page: "https://www.tgju.org/profile/rob" },
} as const;
const TROY_OUNCE_GRAMS = 31.1034768;
const GOLD_18K_SHARE = 18 / 24;

function quote(symbol: LiveSymbol, assetType: AssetType, price: number, source: string): MarketQuote {
  return { symbol, assetType, price, source, fetchedAt: new Date().toISOString() };
}

export async function fetchUsdQuote(): Promise<MarketQuote | null> {
  const result = await fetchWithFallback([
    { name: "tgju-json:price_dollar_rl", run: () => tgjuPrice("price_dollar_rl") },
    { name: "tgju-page:price_dollar_rl", run: () => scrapeTgjuProfile(dollarPage) },
    { name: "nobitex:usdt-rls", run: nobitexUsdtRial },
  ]);
  return result ? quote("USD", "usd", result.price, result.source) : null;
}

export async function fetchGoldQuote(): Promise<MarketQuote | null> {
  const result = await fetchWithFallback([
    { name: "tgju-json:geram18", run: () => tgjuPrice("geram18") },
    { name: "tgju-page:geram18", run: () => scrapeTgjuProfile(goldPage) },
    { name: "gold-api:XAU*nobitex:usdt-rls", run: gold18RialFromSpot },
  ]);
  return result ? quote("GOLD18", "gold", result.price, result.source) : null;
}

export async function fetchCoinQuote(symbol: keyof typeof coinFeeds): Promise<MarketQuote | null> {
  const coin = coinFeeds[symbol];
  const result = await fetchWithFallback([
    { name: `tgju-json:${coin.key}`, run: () => tgjuPrice(coin.key) },
    { name: `tgju-page:${coin.key}`, run: () => scrapeTgjuProfile(coin.page) },
  ]);
  return result ? quote(symbol, "coin", result.price, result.source) : null;
}

export async function fetchBtcQuote(): Promise<MarketQuote | null> {
  const result = await fetchWithFallback([
    { name: "nobitex:btc-usdt", run: nobitexBtcUsdt },
    { name: "binance:BTCUSDT", run: binanceBtcUsdt },
    { name: "coingecko:bitcoin-usd", run: coingeckoBtcUsd },
    { name: "tgju-json:crypto-bitcoin-irr/usd", run: tgjuJsonBtcUsdt },
    { name: "tgju-page:crypto-bitcoin-irr/usd", run: tgjuPageBtcUsdt },
  ]);
  return result ? quote("BTC", "crypto", result.price, result.source) : null;
}

async function nobitexUsdtRial(): Promise<number> {
  const text = await fetchText(
    "https://apiv2.nobitex.ir/market/stats?srcCurrency=usdt&dstCurrency=rls",
    4_000,
  );
  const body = parseMarketJson(text, "nobitex usdt-rls") as { stats?: { "usdt-rls"?: { latest?: string } } };
  const price = Number(body.stats?.["usdt-rls"]?.latest);
  if (!Number.isFinite(price) || price <= 0) throw new MarketShapeError("nobitex usdt-rls missing");
  return price;
}

/** 18k gram in rials: global ounce converted with the Nobitex tether rate, not tgju. */
async function gold18RialFromSpot(): Promise<number> {
  const [ounceUsd, rialPerUsdt] = await Promise.all([goldApiOunceUsd(), nobitexUsdtRial()]);
  return (ounceUsd / TROY_OUNCE_GRAMS) * GOLD_18K_SHARE * rialPerUsdt;
}

export async function fetchUsdtQuote(): Promise<MarketQuote | null> {
  const result = await fetchWithFallback([
    { name: "nobitex:usdt-rls", run: nobitexUsdtRial },
    { name: "tgju-json:crypto-tether-toman", run: async () => (await tgjuPrice("crypto-tether-toman")) * 10 },
  ]);
  return result ? quote("USDT", "usd", result.price, result.source) : null;
}

export async function fetchXauUsdQuote(): Promise<MarketQuote | null> {
  const result = await fetchWithFallback([
    { name: "gold-api:XAU", run: goldApiOunceUsd },
    { name: "tgju-json:ons", run: () => tgjuPrice("ons") },
  ]);
  return result ? quote("XAUUSD", "gold", result.price, result.source) : null;
}

export async function fetchTedpixQuote(): Promise<MarketQuote | null> {
  const result = await fetchWithFallback([
    { name: "tgju-json:gc30", run: () => tgjuPrice("gc30") },
    { name: "tgju-page:gc30", run: () => scrapeTgjuProfile(indexPage) },
  ]);
  return result ? quote("TEDPIX", "stock", result.price, result.source) : null;
}

async function goldApiOunceUsd(): Promise<number> {
  const text = await fetchText("https://api.gold-api.com/price/XAU", 4_000);
  const body = parseMarketJson(text, "gold-api XAU") as { price?: number };
  const price = Number(body.price);
  if (!Number.isFinite(price) || price <= 0) throw new MarketShapeError("gold-api ounce missing");
  return price;
}

async function nobitexBtcUsdt(): Promise<number> {
  const text = await fetchText(
    "https://apiv2.nobitex.ir/market/stats?srcCurrency=btc&dstCurrency=usdt",
    4_000,
  );
  const body = parseMarketJson(text, "nobitex btc-usdt") as { stats?: { "btc-usdt"?: { latest?: string } } };
  const price = Number(body.stats?.["btc-usdt"]?.latest);
  if (!Number.isFinite(price) || price <= 0) throw new MarketShapeError("nobitex price missing");
  return price;
}

async function binanceBtcUsdt(): Promise<number> {
  const tickerText = await fetchText("https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT", 4_000);
  const ticker = parseMarketJson(tickerText, "binance ticker") as { price?: string };
  const btcUsd = Number(ticker.price);
  if (!Number.isFinite(btcUsd) || btcUsd <= 0) throw new MarketShapeError("binance price missing");
  return btcUsd;
}

async function coingeckoBtcUsd(): Promise<number> {
  const text = await fetchText(
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd",
    4_000,
  );
  const body = parseMarketJson(text, "coingecko bitcoin") as { bitcoin?: { usd?: number } };
  const price = Number(body.bitcoin?.usd);
  if (!Number.isFinite(price) || price <= 0) throw new MarketShapeError("coingecko price missing");
  return price;
}

async function tgjuJsonBtcUsdt(): Promise<number> {
  const [btcRial, usdRial] = await Promise.all([
    tgjuPrice("crypto-bitcoin-irr"),
    tgjuPrice("price_dollar_rl"),
  ]);
  return requireBtcUsdt(btcRial, usdRial);
}

async function tgjuPageBtcUsdt(): Promise<number> {
  const [btcRial, usdRial] = await Promise.all([
    scrapeTgjuProfile(bitcoinPage),
    tgjuPrice("price_dollar_rl"),
  ]);
  return requireBtcUsdt(btcRial, usdRial);
}

function requireBtcUsdt(btcRial: number, usdRial: number): number {
  const usdt = btcInUsdt(btcRial, usdRial);
  if (usdt == null) throw new Error("bitcoin dollar conversion failed");
  return usdt;
}

const marketFetchers: Record<LiveSymbol, () => Promise<MarketQuote | null>> = {
  USD: fetchUsdQuote,
  USDT: fetchUsdtQuote,
  GOLD18: fetchGoldQuote,
  EMAMI: () => fetchCoinQuote("EMAMI"),
  BAHAR: () => fetchCoinQuote("BAHAR"),
  NIM: () => fetchCoinQuote("NIM"),
  ROB: () => fetchCoinQuote("ROB"),
  BTC: fetchBtcQuote,
  TEDPIX: fetchTedpixQuote,
  XAUUSD: fetchXauUsdQuote,
};

export async function fetchMarketQuotes(symbols: readonly LiveSymbol[] = liveSymbols): Promise<MarketQuote[]> {
  const quotes = await Promise.all(symbols.map(async (symbol) => {
    try {
      return await marketFetchers[symbol]();
    } catch (error) {
      console.error(`[prices] ${symbol} quote failed`, error);
      return null;
    }
  }));
  return quotes.filter((item): item is MarketQuote => item != null);
}
