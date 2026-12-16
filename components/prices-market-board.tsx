import { formatDollar, formatNumber, toNumber } from "@/lib/finance/format";
import { btcInUsdt } from "@/lib/finance/prices/btc";
import type { Price, PriceDay } from "@/lib/finance/types";

const instruments = [
  { symbol: "USD", title: "دلار آزاد", unit: "ریال" },
  { symbol: "USDT", title: "تتر", unit: "ریال" },
  { symbol: "GOLD18", title: "طلای ۱۸ عیار", unit: "ریال / گرم" },
  { symbol: "EMAMI", title: "سکهٔ امامی", unit: "ریال" },
  { symbol: "TEDPIX", title: "شاخص کل بورس", unit: "واحد" },
  { symbol: "XAUUSD", title: "انس طلا", unit: "دلار" },
  { symbol: "BTC", title: "بیت‌کوین", unit: "دلار" },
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
    <section aria-labelledby="market-board-title" className="surface-card overflow-hidden p-0">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <p className="section-kicker">نبض بازار</p>
          <h2 id="market-board-title" className="mt-1 text-lg font-bold">تابلوی قیمت‌های منتخب</h2>
        </div>
        <p className="text-xs text-muted-foreground">تغییر روزانه نسبت به آخرین روز ثبت‌شده</p>
      </div>
      <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
        {instruments.map((instrument) => {
          const current = latest.get(instrument.symbol);
          const raw = current ? toNumber(current.price) : null;
          const value = raw == null ? null : instrument.symbol === "BTC" ? btcInUsdt(raw, usdRial) : raw;
          const change = current && raw != null && value != null
            ? dayChange(instrument.symbol === "BTC" ? value : raw, current.timestamp, history.get(instrument.symbol) ?? [], instrument.symbol, usdRial)
            : null;
          const tone = change == null ? "text-muted-foreground" : change > 0 ? "text-ok" : change < 0 ? "text-danger" : "text-muted-foreground";
          return (
            <article key={instrument.symbol} className="flex min-h-24 items-center justify-between gap-3 px-5 py-4 sm:border-b sm:border-line sm:px-6 lg:nth-[3n+1]:border-l-0 lg:nth-[3n+2]:border-l lg:nth-[3n]:border-l">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold">{instrument.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{value == null ? "خوراک قیمت در دسترس نیست" : instrument.unit}</p>
              </div>
              <div className="shrink-0 text-left">
                <p className="numeric text-base font-bold tracking-tight">{value == null ? "—" : formatPrice(instrument.symbol, value)}</p>
                <p className={`numeric mt-1 text-xs font-semibold ${tone}`}>
                  {value == null ? "بدون داده" : change == null ? "درصد روزانه نامشخص" : `${change > 0 ? "+" : ""}${formatNumber(change, 2)}٪`}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
