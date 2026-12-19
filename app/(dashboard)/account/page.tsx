import type { Metadata } from "next";
import Link from "next/link";
import { Activity, BellRing, ChevronLeft, LogOut, MessageCircle, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/chrome";
import { signOut } from "@/app/login/actions";

export const metadata: Metadata = { title: "حساب کاربری" };

const accountLinks = [
  {
    href: "/security",
    title: "امنیت و ورود",
    description: "تنظیم ورود دومرحله‌ای و گزینه‌های امنیت حساب",
    icon: ShieldCheck,
  },
  {
    href: "/alerts",
    title: "هشدارها",
    description: "مدیریت هشدارهای دارایی و روش‌های دریافت اعلان",
    icon: BellRing,
  },
  {
    href: "/prices",
    title: "قیمت‌ها و منابع داده",
    description: "تاریخچه، ثبت دستی و تنظیم خوراک قیمت",
    icon: Activity,
  },
  {
    href: "/chat",
    title: "دستیار رهیار",
    description: "دسترسی به گفتگوی موجود و سابقهٔ آن",
    icon: MessageCircle,
  },
];

export default function AccountPage() {
  return (
    <div>
      <PageHeader title="تنظیمات" description="امنیت، اعلان‌ها و منابع داده را از اینجا مدیریت کن." />
      <nav aria-label="تنظیمات حساب کاربری" className="grid max-w-3xl gap-3">
        {accountLinks.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="surface-card group flex min-h-24 items-center gap-4 p-4 transition hover:border-primary/30 hover:bg-accent-soft/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-foreground">{title}</span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span>
            </span>
            <ChevronLeft className="size-5 shrink-0 text-muted-foreground transition group-hover:-translate-x-0.5 group-hover:text-primary" aria-hidden />
          </Link>
        ))}
      </nav>
      <form action={signOut} className="mt-3 max-w-3xl">
        <button
          type="submit"
          className="surface-card group flex min-h-20 w-full items-center gap-4 p-4 text-start transition hover:border-danger/30 hover:bg-danger/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-danger/10 text-danger">
            <LogOut className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-foreground">خروج از حساب</span>
            <span className="mt-1 block text-sm leading-6 text-muted-foreground">پایان نشست فعلی رهیار</span>
          </span>
        </button>
      </form>
    </div>
  );
}
