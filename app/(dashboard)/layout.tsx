import { AppBadge } from "@/components/app-badge";
import { BackgroundPriceSync } from "@/components/background-price-sync";
import { DashboardFrame } from "@/components/dashboard-nav";
import { RememberPrices } from "@/components/remember-prices";
import { readActiveAlerts, readRows } from "@/lib/finance/queries";
import { latestOfflinePrices, type OfflinePriceSource } from "@/lib/pwa/offline-prices";
import { requireSession } from "@/lib/supabase/auth";
import { perfSpan } from "@/lib/perf/temporary";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  const [alerts, prices] = await perfSpan("layout.parallel_queries", () => Promise.all([
    readActiveAlerts(session.supabase),
    readRows<OfflinePriceSource>(
      session.supabase
        .from("prices")
        .select("asset_type, symbol, price, timestamp")
        .order("timestamp", { ascending: false })
        .limit(100),
      "db.prices.latest100",
    ),
  ]), undefined, "dashboard-layout");
  const activeCount = alerts.ok
    ? alerts.data.filter((alert) => alert.kind !== "allocation_deviation").length
    : null;

  return (
    <>
      <AppBadge count={activeCount} />
      <BackgroundPriceSync />
      {prices.ok ? <RememberPrices rows={latestOfflinePrices(prices.data)} /> : null}
      <DashboardFrame email={session.email}>{children}</DashboardFrame>
    </>
  );
}
