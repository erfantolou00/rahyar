"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  ArrowLeftRight,
  Bell,
  ChartNoAxesCombined,
  CircleUserRound,
  Ellipsis,
  FileText,
  Home,
  MessageCircle,
  SlidersHorizontal,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

type NavigationLink = { href: string; label: string; icon: LucideIcon };

const navigationGroups: { label: string; links: NavigationLink[] }[] = [
  {
    label: "نمای کلی",
    links: [{ href: "/", label: "خانه", icon: Home }],
  },
  {
    label: "مدیریت دارایی",
    links: [
      { href: "/basket", label: "سبد دارایی", icon: WalletCards },
      { href: "/transactions", label: "تراکنش‌ها", icon: ArrowLeftRight },
      { href: "/allocations", label: "تخصیص دارایی", icon: SlidersHorizontal },
    ],
  },
  {
    label: "تحلیل و بازار",
    links: [
      { href: "/reports", label: "تحلیل و گزارش", icon: ChartNoAxesCombined },
      { href: "/prices", label: "قیمت‌های بازار", icon: Activity },
      { href: "/chat", label: "دستیار رهیار", icon: MessageCircle },
    ],
  },
  {
    label: "حساب کاربری",
    links: [{ href: "/account", label: "حساب کاربری", icon: CircleUserRound }],
  },
];

const primaryLinks = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/basket", label: "سبد", icon: WalletCards },
  { href: "/transactions", label: "تراکنش", icon: ArrowLeftRight },
  { href: "/reports", label: "تحلیل", icon: FileText },
] satisfies NavigationLink[];

const secondaryLinks = navigationGroups.flatMap((group) => group.links).filter((link) =>
  !primaryLinks.some((primary) => primary.href === link.href),
);

function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

export function DashboardFrame({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const chat = pathname === "/chat";

  return (
    <div className="flex h-dvh min-h-0 flex-col bg-background">
      <DashboardTopbar email={email} />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <DesktopSidebar pathname={pathname} />
        <main
          className={
            chat
              ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
              : "min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7 xl:px-10 xl:py-9"
          }
        >
          {chat ? children : <div className="mx-auto w-full max-w-[1440px]">{children}</div>}
        </main>
      </div>
      <MobileNavigation pathname={pathname} />
    </div>
  );
}

function DashboardTopbar({ email }: { email: string }) {
  return (
    <header className="relative z-20 flex min-h-[4.5rem] shrink-0 items-center justify-between border-b border-line bg-card px-4 sm:px-7 xl:px-9">
      <Link href="/" aria-label="رهیار، خانه" className="flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:gap-3">
        <Image src="/logo.png" alt="" width={42} height={42} priority className="size-9 rounded-xl object-cover sm:size-10" />
        <span className="font-sans text-lg font-black tracking-tight text-foreground sm:text-xl">رهیار</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="اعلان‌ها؛ به‌زودی"
          title="اعلان‌ها"
          className="inline-grid size-10 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Bell className="size-5" aria-hidden />
        </button>
        <Link
          href="/account"
          aria-label={`حساب کاربری ${email}`}
          title={email}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2.5 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3"
        >
          <CircleUserRound className="size-5 shrink-0 text-primary" aria-hidden />
          <span className="hidden max-w-56 truncate sm:inline" dir="ltr">{email}</span>
        </Link>
      </div>
    </header>
  );
}

function DesktopSidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="hidden w-[264px] shrink-0 border-l border-line bg-card xl:flex xl:flex-col">
      <nav aria-label="ناوبری اصلی" className="flex-1 overflow-y-auto px-4 py-6">
        {navigationGroups.map((group) => (
          <section key={group.label} className="mb-7 last:mb-0">
            <h2 className="mb-2 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground">{group.label}</h2>
            <ul className="grid gap-1">
              {group.links.map(({ href, label, icon: Icon }) => {
                const active = isActivePath(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch
                      aria-current={active ? "page" : undefined}
                      className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                        active
                          ? "bg-secondary text-secondary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon className={`size-[18px] shrink-0 ${active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"}`} aria-hidden />
                      <span>{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
      <div className="m-4 rounded-2xl bg-muted/75 p-4">
        <p className="text-sm font-semibold">رهیار، کنار سرمایه‌ات</p>
        <p className="mt-1 text-xs leading-6 text-muted-foreground">ارزش، عملکرد و ترکیب دارایی‌ها را یک‌جا دنبال کن.</p>
      </div>
    </aside>
  );
}

function MobileNavigation({ pathname }: { pathname: string }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const secondaryActive = secondaryLinks.some((link) => isActivePath(pathname, link.href));

  return (
    <nav
      aria-label="ناوبری اصلی"
      className="relative z-30 shrink-0 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md xl:hidden"
      onKeyDown={(event) => {
        if (event.key === "Escape") setMoreOpen(false);
      }}
    >
      {moreOpen ? (
        <div
          id="mobile-more-links"
          className="absolute inset-x-3 bottom-full mb-2 grid grid-cols-2 gap-2 rounded-2xl border border-line bg-popover p-3 shadow-xl sm:inset-x-6"
        >
          {secondaryLinks.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                prefetch
                aria-current={active ? "page" : undefined}
                onClick={() => setMoreOpen(false)}
                className={`flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                  active ? "bg-secondary text-secondary-foreground" : "text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>
      ) : null}
      <div className="grid min-h-16 grid-cols-5">
        {primaryLinks.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              prefetch
              aria-current={active ? "page" : undefined}
              onClick={() => setMoreOpen(false)}
              className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${
                active ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="size-5" aria-hidden />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          aria-label="بیشتر"
          aria-expanded={moreOpen}
          aria-controls={moreOpen ? "mobile-more-links" : undefined}
          onClick={() => setMoreOpen((open) => !open)}
          className={`flex min-w-0 flex-col items-center justify-center gap-1 px-1 text-[11px] transition focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring ${
            moreOpen || secondaryActive ? "font-semibold text-primary" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Ellipsis className="size-5" aria-hidden />
          <span>بیشتر</span>
        </button>
      </div>
    </nav>
  );
}
