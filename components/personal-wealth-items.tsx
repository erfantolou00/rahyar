import { createPersonalItem, deletePersonalItem, updatePersonalItem } from "@/app/(dashboard)/basket/personal-actions";
import { formatMoney } from "@/lib/finance/format";
import type { PersonalWealthItem } from "@/lib/finance/wealth";
import { InfoTip } from "@/components/info-tip";

const labels = { asset: "دارایی شخصی", receivable: "طلب", liability: "بدهی" } as const;

export function PersonalWealthItems({ items }: { items: PersonalWealthItem[] | null }) {
  return (
    <section className="surface-card mb-5 p-4 sm:p-5" aria-label="دارایی‌ها و بدهی‌های شخصی">
      <h2 className="font-semibold">دارایی‌ها و بدهی‌های شخصی</h2>
      <div className="mt-2"><InfoTip text="املاک را در فهرست دارایی‌ها ثبت کن؛ اینجا فقط موارد دیگری را وارد کن که در سبد ثبت نشده‌اند. وام در این بخش ثبت نمی‌شود." /></div>
      {items == null ? <p className="mt-3 text-sm text-danger">داده‌های شخصی در دسترس نیست؛ جدول مربوط باید نصب شود یا اتصال بررسی شود.</p> : <>
        <ul className="mt-3 grid gap-2">
          {items.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-3">
            <span>{item.name} · {labels[item.kind]} · <span className="numeric" dir="ltr">{formatMoney(Number(item.amount))}</span></span>
            <form action={deletePersonalItem}><input type="hidden" name="id" value={item.id} /><button className="text-sm text-danger" type="submit">حذف</button></form>
            <details className="w-full"><summary className="cursor-pointer text-sm">ویرایش</summary><form action={updatePersonalItem} className="mt-2 grid gap-2 sm:grid-cols-3"><input type="hidden" name="id" value={item.id} /><input name="name" aria-label={`نام ${item.name}`} defaultValue={item.name} maxLength={80} required className="field-input" /><input name="amount" aria-label={`مبلغ ${item.name} به ریال`} defaultValue={String(item.amount)} inputMode="decimal" dir="ltr" required className="field-input" /><button type="submit" className="min-h-10 rounded-xl bg-secondary px-4 font-semibold text-secondary-foreground">ذخیره</button></form></details>
          </li>)}
        </ul>
        <form action={createPersonalItem} className="mt-4 grid gap-2 sm:grid-cols-4">
          <select name="kind" aria-label="نوع قلم شخصی" className="field-input" defaultValue="asset">{Object.entries(labels).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}</select>
          <input name="name" aria-label="نام قلم شخصی" placeholder="نام" maxLength={80} required className="field-input" />
          <input name="amount" aria-label="مبلغ قلم شخصی به ریال" placeholder="مبلغ به ریال" inputMode="decimal" dir="ltr" required className="field-input" />
          <button type="submit" className="min-h-10 rounded-xl bg-secondary px-4 font-semibold text-secondary-foreground">افزودن</button>
        </form>
      </>}
    </section>
  );
}
