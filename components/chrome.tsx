import type { ReactNode } from "react";
import { InfoTip } from "@/components/info-tip";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col items-start justify-between gap-3 sm:flex-row sm:gap-4">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{title}</h1>
        {description ? <span className="mt-2 inline-flex items-center"><InfoTip text={description} /></span> : null}
      </div>
      {action}
    </header>
  );
}

export function Panel({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="surface-card overflow-hidden">
      {title ? <h2 className="mb-4 text-base font-semibold leading-6">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Notice({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="mb-4 rounded-xl border border-danger/20 bg-danger/5 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="text-sm leading-7 text-muted-foreground">{children}</p>;
}

export function SchemaNotice({ missing }: { missing: boolean }) {
  return (
    <Panel>
      <p className="text-sm leading-7">
        {missing
          ? "جدول‌ها هنوز در پایگاه داده نیستند. migration را روی Supabase اجرا کنید و صفحه را دوباره باز کنید."
          : "خواندن داده‌ها ممکن نشد. اتصال Supabase و سیاست‌های دسترسی را بررسی کنید."}
      </p>
    </Panel>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid min-w-0 gap-2 text-sm">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function SubmitButton({ children }: { children: ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export const primaryControlClass =
  "inline-flex h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:pointer-events-none disabled:opacity-50";

export const quietControlClass =
  "inline-flex h-11 items-center justify-center rounded-lg border border-line bg-card px-4 text-sm font-medium hover:bg-accent-soft disabled:pointer-events-none disabled:opacity-50";

const errorMessages: Record<string, string> = {
  invalid: "اطلاعات واردشده کامل یا معتبر نیست.",
  save: "ذخیره انجام نشد. دوباره تلاش کنید.",
  oversell: "مقدار فروش از موجودی همین دارایی بیشتر است.",
  ledger: "خرید و فروش برای وجه نقد ثبت نمی‌شود. برای آن از واریز و برداشت استفاده کنید.",
  cash: "حساب نقدی برای تسویه این معامله پیدا نشد.",
  empty: "برای اصلاح میانگین باید از این دارایی موجودی داشته باشید.",
  unit: "مبنای قیمت این نماد با دارایی موجود یکی نیست.",
  open: "این دارایی هنوز موجودی دارد. اول موجودی را صفر کنید.",
  currency: "ارز حساب با دارایی یکی نیست.",
  account: "حساب دفتر پیدا نشد.",
  history: "این دارایی سابقه دارد و حذف نمی‌شود.",
  prices: "قیمت‌ها به‌روز نشد. دوباره تلاش کنید.",
  push_missing: "ابتدا اعلان مرورگر را فعال کنید یا شناسه گفتگوی بله را ذخیره کنید.",
  bale_token: "توکن بازوی بله در سرور تنظیم نشده است.",
  bale_chat: "شناسه گفتگو پیدا نشد. در بله به بازو پیام بدهید و دوباره تلاش کنید.",
  bale_invalid: "شناسه گفتگوی بله باید یک عدد باشد.",
  bale_self: "این عدد شناسهٔ خود بازو است، نه گفتگوی شما. در بله به بازو پیام بدهید و «خواندن شناسه از بله» را بزنید.",
  push: "ارسال اعلان انجام نشد. هشدارهای ناموفق برای تلاش بعدی مانده‌اند.",
};

export function errorMessage(code: string | undefined): string | null {
  if (!code) return null;
  return errorMessages[code] ?? null;
}
