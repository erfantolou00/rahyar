import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, Bell, CircleAlert, Clock3, WalletCards } from "lucide-react";
import { AssetChart } from "@/components/dashboard/asset-chart";
import { Card } from "@/components/dashboard/card";
import { InteractiveLineChart } from "@/components/dashboard/chart-container";
import { KpiTile } from "@/components/dashboard/kpi-tile";
import { AlertRow } from "@/components/dashboard/alert-row";
import { SideBadge } from "@/components/dashboard/side-badge";
import { toneClassName } from "@/lib/overview/tone";
import type { OverviewView } from "@/lib/overview/view";

function SampleBanner({ reason }: { reason: NonNullable<OverviewView["sampleReason"]> }) {
  const copy =
    reason === "preview"
      ? "این چیدمان با اعداد نمونه پر شده تا ظاهر نهایی دیده شود. انحراف تخصیص و ماکرو پایین صفحه از دفتر واقعی شماست."
      : "هنوز دارایی یا تراکنشی ثبت نشده. کارت‌ها با اعداد نمونه پر شده‌اند تا چیدمان نهایی دیده شود.";

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-sm leading-6">{copy}</p>
      <Link href="/basket" className="shrink-0 text-sm font-semibold text-foreground underline decoration-warn/60 underline-offset-4">
        رفتن به سبد
      </Link>
    </div>
  );
}

export function LegacyOverviewDashboard({ view }: { view: OverviewView }) {
  const total = view.kpis[0];
  const today = view.kpis[1];
  const returnKpi = view.kpis[2];

  return (
    <div className="grid gap-5">
      {view.sample && view.sampleReason ? <SampleBanner reason={view.sampleReason} /> : null}

      <section aria-label="خلاصه مالی سبد" className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(19rem,.9fr)]">
        <div className="grid min-w-0 content-start self-start gap-5">
          {total ? (
            <article className="portfolio-hero relative overflow-hidden rounded-[1.4rem] p-4 sm:p-5 lg:p-6">
              <div className="relative z-10 flex min-h-32 flex-col justify-between gap-4 sm:min-h-36 sm:flex-row sm:items-end">
                <div className="min-w-0">
                  <p className="portfolio-hero-muted text-sm font-medium">ارزش کل دارایی‌های ثبت‌شده</p>
                  <p className="numeric mt-2 whitespace-nowrap text-2xl font-bold tracking-tight sm:text-3xl lg:text-[2rem]">
                    {total.exactValue ?? total.value}
                  </p>
                  {(total.exactValue ? "ریال" : total.unit) ? (
                    <p className="portfolio-hero-muted mt-1 text-sm">{total.exactValue ? "ریال" : total.unit}</p>
                  ) : null}
                  <p className="portfolio-hero-muted mt-2 text-xs leading-5">{total.hint}</p>
                </div>
                <Link
                  href="/basket"
                  className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl bg-white/12 px-4 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  مشاهدهٔ دارایی‌ها
                  <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </div>
              <span aria-hidden className="pointer-events-none absolute -left-12 -top-20 size-64 rounded-full border border-white/10" />
              <span aria-hidden className="pointer-events-none absolute -left-2 -top-10 size-44 rounded-full border border-white/10" />
            </article>
          ) : null}

          <Card
            title="روند ارزش دارایی‌های ثبت‌شده"
            description={view.seriesCaption}
            action={
              view.seriesDelta ? (
                <span className={`numeric rounded-full bg-muted px-3 py-1.5 text-sm font-semibold ${toneClassName[view.seriesDelta.tone]}`}>
                  {view.seriesDelta.text}
                </span>
              ) : null
            }
            className="min-w-0"
          >
            <InteractiveLineChart
              points={view.series.map((point) => ({ label: point.label, value: point.value }))}
              unit="ریال"
            />
          </Card>
          <Card
            title="ترکیب دارایی"
            description="سهم هر طبقه از ارزش فعلی سبد."
            action={
              <Link href="/allocations" aria-label="جزئیات تخصیص" className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <ArrowUpLeft className="size-4" aria-hidden />
              </Link>
            }
            className="min-w-0"
          >
            <AssetChart slices={view.slices} />
          </Card>
        </div>

        <div className="grid min-w-0 content-start self-start gap-5 sm:grid-cols-2 xl:grid-cols-1">
          {today ? (
            <KpiTile
              label={today.label}
              value={today.value}
              unit={today.unit}
              hint={today.hint}
              valueTone={today.valueTone}
              delta={today.delta}
              density="regular"
            />
          ) : null}
          {returnKpi ? (
            <KpiTile
              label={returnKpi.label}
              value={returnKpi.value}
              unit={returnKpi.unit}
              hint={returnKpi.hint}
              valueTone={returnKpi.valueTone}
              delta={returnKpi.delta}
              density="regular"
            />
          ) : null}
          <Card
            title="فعالیت‌های اخیر"
            description="پنج تراکنش آخر دفتر شما."
            action={<Link href="/transactions" className="text-xs font-semibold text-primary underline underline-offset-4">دفتر تراکنش‌ها</Link>}
            className="sm:col-span-2 min-w-0 xl:col-span-1"
          >
            {view.trades.length === 0 ? (
              <p className="rounded-xl bg-muted/70 px-4 py-3 text-sm leading-7 text-muted-foreground">{view.tradesNote}</p>
            ) : (
              <ul className="divide-y divide-line">
                {view.trades.map((trade) => (
                  <li key={trade.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex min-w-0 items-center gap-3">
                      <SideBadge side={trade.side} label={trade.sideLabel} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{trade.title}</span>
                        {trade.note ? <span className="mt-0.5 block truncate text-xs text-muted-foreground">{trade.note}</span> : null}
                      </span>
                    </span>
                    <span className="shrink-0 text-end">
                      <span className="numeric block text-sm font-medium">{trade.qty}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{trade.when}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card
            title="هشدارهای فعال"
            description="مواردی که برای پیگیری به توجه نیاز دارند."
            action={<Link href="/alerts" className="text-xs font-semibold text-primary underline underline-offset-4">همهٔ هشدارها</Link>}
            className="sm:col-span-2 min-w-0 xl:col-span-1"
          >
            {view.alerts.length === 0 ? (
              <p className="rounded-xl bg-muted/70 px-4 py-3 text-sm leading-7 text-muted-foreground">{view.alertsNote}</p>
            ) : (
              <ul className="grid gap-3">{view.alerts.map((alert) => <AlertRow key={alert.id} title={alert.title} meta={alert.meta} />)}</ul>
            )}
          </Card>
        </div>
      </section>

    </div>
  );
}

function SectionLabel({ icon: Icon, children }: { icon: typeof WalletCards; children: string }) {
  return (
    <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-muted-foreground">
      <Icon className="size-4 text-primary" aria-hidden />
      <span>{children}</span>
    </div>
  );
}

export function OverviewDashboard({ view }: { view: OverviewView }) {
  const total = view.kpis[0];
  const today = view.kpis[1];
  const returnKpi = view.kpis[2];

  return (
    <div className="grid gap-6">
      {view.sample && view.sampleReason ? <SampleBanner reason={view.sampleReason} /> : null}

      <section aria-label="خلاصه مالی سبد" className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(20rem,.75fr)]">
        {total ? (
          <article className="portfolio-hero relative min-h-[16rem] overflow-hidden rounded-[1.5rem] p-5 sm:p-7">
            <div className="relative z-10 flex h-full min-h-[13rem] flex-col justify-between gap-8">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-white/75"><WalletCards className="size-4" aria-hidden /><span>نمای کلی سبد</span></div>
                <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/75">امروز</span>
              </div>
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                <div className="min-w-0">
                  <p className="text-sm text-white/70">ارزش کل دارایی‌های ثبت‌شده</p>
                  <p className="numeric mt-2 whitespace-nowrap text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.75rem]">{total.exactValue ?? total.value}</p>
                  <p className="mt-1 text-sm text-white/65">{total.exactValue ? "ریال" : total.unit}</p>
                  <p className="mt-3 text-xs leading-5 text-white/60">{total.hint}</p>
                </div>
                <Link href="/basket" className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[#075e3d] transition hover:bg-white/90">
                  مشاهده دارایی‌ها <ArrowLeft className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
            <span aria-hidden className="pointer-events-none absolute -left-16 -top-20 size-72 rounded-full border border-white/10" />
            <span aria-hidden className="pointer-events-none absolute -left-1 -top-10 size-52 rounded-full border border-white/10" />
            <span aria-hidden className="pointer-events-none absolute -bottom-28 right-10 size-72 rounded-full bg-white/[0.04] blur-2xl" />
          </article>
        ) : null}
        <div className="grid min-w-0 grid-cols-2 gap-4 xl:grid-cols-1">
          {today ? <KpiTile label={today.label} value={today.value} unit={today.unit} hint={today.hint} valueTone={today.valueTone} delta={today.delta} density="regular" /> : null}
          {returnKpi ? <KpiTile label={returnKpi.label} value={returnKpi.value} unit={returnKpi.unit} hint={returnKpi.hint} valueTone={returnKpi.valueTone} delta={returnKpi.delta} density="regular" /> : null}
        </div>
      </section>

      <section className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(20rem,.65fr)]">
        <Card title="روند ارزش دارایی‌ها" description={view.seriesCaption} action={view.seriesDelta ? <span className={`numeric rounded-full bg-muted px-3 py-1.5 text-sm font-semibold ${toneClassName[view.seriesDelta.tone]}`}>{view.seriesDelta.text}</span> : null} className="min-w-0">
          <InteractiveLineChart points={view.series.map((point) => ({ label: point.label, value: point.value }))} unit="ریال" />
        </Card>
        <Card title="ترکیب دارایی" description="سهم هر طبقه از ارزش فعلی سبد." action={<Link href="/allocations" aria-label="جزئیات تخصیص" className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"><ArrowUpLeft className="size-4" aria-hidden /></Link>} className="min-w-0">
          <AssetChart slices={view.slices} />
        </Card>
      </section>

      <section className="grid min-w-0 gap-4 lg:grid-cols-2">
        <Card title="فعالیت‌های اخیر" description="آخرین تغییرات ثبت‌شده در دفتر شما." action={<Link href="/transactions" className="text-xs font-semibold text-primary underline underline-offset-4">دفتر تراکنش‌ها</Link>} className="min-w-0">
          <SectionLabel icon={Clock3}>آخرین رویدادها</SectionLabel>
          {view.trades.length === 0 ? <p className="rounded-xl bg-muted/70 px-4 py-3 text-sm leading-7 text-muted-foreground">{view.tradesNote}</p> : <ul className="divide-y divide-line">{view.trades.map((trade) => <li key={trade.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"><span className="flex min-w-0 items-center gap-3"><SideBadge side={trade.side} label={trade.sideLabel} /><span className="min-w-0"><span className="block truncate text-sm font-medium">{trade.title}</span>{trade.note ? <span className="mt-0.5 block truncate text-xs text-muted-foreground">{trade.note}</span> : null}</span></span><span className="shrink-0 text-end"><span className="numeric block text-sm font-medium">{trade.qty}</span><span className="mt-0.5 block text-xs text-muted-foreground">{trade.when}</span></span></li>)}</ul>}
        </Card>
        <Card title="هشدارهای فعال" description="مواردی که برای پیگیری به توجه نیاز دارند." action={<Link href="/alerts" className="text-xs font-semibold text-primary underline underline-offset-4">همه هشدارها</Link>} className="min-w-0">
          <SectionLabel icon={Bell}>توجه امروز</SectionLabel>
          {view.alerts.length === 0 ? <p className="rounded-xl bg-muted/70 px-4 py-3 text-sm leading-7 text-muted-foreground">{view.alertsNote}</p> : <ul className="grid gap-3">{view.alerts.map((alert) => <AlertRow key={alert.id} title={alert.title} meta={alert.meta} />)}</ul>}
        </Card>
      </section>

      <div className="rounded-2xl border border-line bg-card/60 px-4 py-3 text-sm text-muted-foreground sm:px-5"><div className="flex items-start gap-3"><CircleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /><p className="leading-6">اعداد این صفحه فقط از سبد، دفتر و گزارش‌های ذخیره‌شده خوانده می‌شوند. برای جزئیات بیشتر، از مسیرهای دارایی‌ها و گزارش‌ها استفاده کنید.</p></div></div>
    </div>
  );
}
