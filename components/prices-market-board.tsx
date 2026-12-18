import { formatDollar, formatNumber, toNumber } from "@/lib/finance/format";
import { btcInUsdt } from "@/lib/finance/prices/btc";
import type { Price, PriceDay } from "@/lib/finance/types";
import { Bitcoin, ChartNoAxesCombined, CircleDollarSign, Coins, Landmark, Sun, Wallet } from "lucide-react";

const instruments = [
  { symbol: "USD", title: "دلار آزاد", unit: "ریال", Icon: CircleDollarSign, color: "text-emerald-700", surface: "bg-emerald-50" },
  { symbol: "USDT", title: "تتر", unit: "ریال", Icon: Wallet, color: "text-cyan-700", surface: "bg-cyan-50" },
  { symbol: "GOLD18", title: "طلای ۱۸ عیار", unit: "ریال / گرم", Icon: Coins, color: "text-amber-700", surface: "bg-amber-50" },
  { symbol: "EMAMI", title: "سکهٔ امامی", unit: "ریال", Icon: Landmark, color: "text-orange-700", surface: "bg-orange-50" },
  { symbol: "TEDPIX", title: "شاخص کل بورس", unit: "واحد", Icon: ChartNoAxesCombined, color: "text-blue-700", surface: "bg-blue-50" },
  { symbol: "XAUUSD", title: "انس طلا", unit: "دلار", Icon: Sun, color: "text-yellow-700", surface: "bg-yellow-50" },
  { symbol: "BTC", title: "بیت‌کوین", unit: "دلار", Icon: Bitcoin, color: "text-violet-700", surface: "bg-violet-50" },
] as const;

function tehranDay(timestamp: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function dayChange(current: number, timestamp: string, days: PriceDay[], symbol: string, usdRial: number | null): number | null {
  const today = tehranDay(timestamp);
  const previous = days
    .filter((row) => row.day < today)
    .map((row) => {
      const price = toNumber(row.price);
      return symbol === "BTC" ? btcInUsdt(price, usdRial) : price;
    })
    .find((price): price is number => price != null && price > 0);
  return previous ? ((current - previous) / previous) * 100 : null;
}

function formatPrice(symbol: string, value: number): string {
  return symbol === "BTC" ? formatDollar(value) : formatNumber(value, 0);
}

export function PricesMarketBoard({ prices, days, usdRial }: { prices: Price[]; days: PriceDay[]; usdRial: number | null }) {
  const latest = new Map(prices.map((row) => [row.symbol.toUpperCase(), row]));
  const history = new Map<string, PriceDay[]>();
  for (const row of days) {
    const key = row.symbol.toUpperCase();
    const list = history.get(key) ?? [];
    if (list.length < 2) list.push(row);
    history.set(key, list);
  }

  return (
    <section aria-labelledby="market-board-title" className="surface-card overflow-hidden border-primary/10 bg-gradient-to-br from-card via-card to-primary/[0.035] p-0">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line/80 px-5 py-5 sm:px-6">
        <div>
          <p className="section-kicker">نبض بازار</p>
          <h2 id="market-board-title" className="mt-1 text-lg font-bold">تابلوی قیمت‌های منتخب</h2>
        </div>
        <p className="rounded-full bg-muted/70 px-3 py-1.5 text-xs text-muted-foreground">تغییر روزانه نسبت به آخرین روز ثبت‌شده</p>
      </div>
      <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2 xl:grid-cols-3">
        {instruments.map((instrument) => {
          const current = latest.get(instrument.symbol);
          const raw = current ? toNumber(current.price) : null;
          const value = raw == null ? null : instrument.symbol === "BTC" ? btcInUsdt(raw, usdRial) : raw;
          const change = current && raw != null && value != null
            ? dayChange(instrument.symbol === "BTC" ? value : raw, current.timestamp, history.get(instrument.symbol) ?? [], instrument.symbol, usdRial)
            : null;
          const tone = change == null ? "text-muted-foreground" : change > 0 ? "text-ok" : change < 0 ? "text-danger" : "text-muted-foreground";
          const Icon = instrument.Icon;
          return (
            <article key={instrument.symbol} className="group flex min-h-28 items-center justify-between gap-3 rounded-2xl border border-line/80 bg-card/90 px-4 py-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-md sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${instrument.surface} ${instrument.color}`}>
                  <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{instrument.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{value == null ? "خوراک قیمت در دسترس نیست" : instrument.unit}</p>
                </div>
              </div>
              <div className="shrink-0 text-left">
                <p className="numeric text-base font-bold tracking-tight sm:text-lg">{value == null ? "—" : formatPrice(instrument.symbol, value)}</p>
                <p className={`numeric mt-1 inline-flex min-h-6 items-center justify-center rounded-full px-2 text-xs font-semibold ${change == null ? "bg-muted/70" : change > 0 ? "bg-emerald-50" : change < 0 ? "bg-rose-50" : "bg-muted/70"} ${tone}`}>
                  {value == null ? "بدون داده" : change == null ? "تغییر نامشخص" : `${change > 0 ? "+" : ""}${formatNumber(change, 2)}٪`}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
