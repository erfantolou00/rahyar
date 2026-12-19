import { formatMoney } from "@/lib/finance/format";
import type { WealthSummary } from "@/lib/finance/wealth";
import { InfoTip } from "@/components/info-tip";

export function WealthSummaryPanel({ summary }: { summary: WealthSummary }) {
  const investmentValue = summary.investmentValueComplete ? formatMoney(summary.investments.totalValue) : "نامشخص؛ قیمت برخی دارایی‌ها موجود نیست";
  const personalValue = summary.personalAssets == null ? "نامشخص" : formatMoney(summary.personalAssets);
  const liabilities = summary.liabilities == null ? "نامشخص" : formatMoney(summary.liabilities);
  const netWorth = summary.netWorth == null ? "نامشخص" : formatMoney(summary.netWorth);
  const profit = summary.investmentProfitComplete && summary.investments.totalAbsolute != null
    ? formatMoney(summary.investments.totalAbsolute)
    : "نامشخص؛ اطلاعات قیمت یا بهای خرید ناقص است";
  return (
    <section aria-label="تفکیک دارایی‌ها" className="surface-card mb-5 p-4 sm:p-5">
      <h2 className="font-semibold">دارایی‌های سرمایه‌گذاری و شخصی</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div><p className="text-sm text-muted-foreground">ارزش دارایی‌های سرمایه‌گذاری</p><p className="numeric mt-1 font-semibold" dir="ltr">{investmentValue}</p></div>
        <div><p className="text-sm text-muted-foreground">سود و زیان تحقق‌نیافتهٔ سرمایه‌گذاری</p><p className="numeric mt-1 font-semibold" dir="ltr">{profit}</p></div>
        <div><p className="text-sm text-muted-foreground">دارایی‌های شخصی و مطالبات</p><p className="numeric mt-1 font-semibold" dir="ltr">{personalValue}</p></div>
        <div><p className="text-sm text-muted-foreground">بدهی‌های ثبت‌شده</p><p className="numeric mt-1 font-semibold" dir="ltr">{liabilities}</p></div>
        <div><p className="text-sm text-muted-foreground">ارزش خالص ثبت‌شده</p><p className="numeric mt-1 font-semibold" dir="ltr">{netWorth}</p></div>
      </div>
      <div className="mt-4"><InfoTip text="ارزش خالص بر پایهٔ اقلام ثبت‌شده است و دارایی‌های جاافتاده یا بدهی‌های ثبت‌نشده را در نظر نمی‌گیرد. سود و زیان سرمایه‌گذاری بر اساس بهای خرید است." /></div>
    </section>
  );
}
