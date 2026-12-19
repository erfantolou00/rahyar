import { NextResponse } from "next/server";
import { presentNightlyChart, sameOwner } from "@/lib/finance/holding-chart";
import { basketFromAssets, loadLatestPrices, missingSchema } from "@/lib/finance/queries";
import { shiftDays, todayKey } from "@/lib/finance/holding-growth";
import { toNumber } from "@/lib/finance/format";
import type { HoldingClose } from "@/lib/finance/book-history";
import { getAuthorizedSession } from "@/lib/supabase/auth";
import { perfSpan } from "@/lib/perf/temporary";

export const dynamic = "force-dynamic";

const assetIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await perfSpan("chart.getAuthorizedSession", () => getAuthorizedSession(), undefined, "asset-chart");
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await context.params;
  if (!assetIdPattern.test(id)) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const asset = await perfSpan("db.assets.ownership", () => session.supabase
    .from("assets")
    .select("*")
    .eq("id", id)
    .eq("user_id", session.userId)
    .maybeSingle(), (value) => ({ rowCount: value.data ? 1 : 0, status: value.error ? "error" : "ok" }), "asset-chart");
  if (asset.error) {
    console.error(asset.error);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
  if (!asset.data || asset.data.type === "loan" || !sameOwner(asset.data.user_id, session.userId)) {
    return NextResponse.json({ error: "missing" }, { status: 404 });
  }
  const assetRow = asset.data;

  const today = todayKey();
  const [snapshots, prices] = await perfSpan("chart.parallel_data", () => Promise.all([
    perfSpan("db.holding_snapshots", () => session.supabase
      .from("holding_snapshots")
      .select("asset_id,day,price,value")
      .eq("user_id", session.userId)
      .eq("asset_id", id)
      .gte("day", shiftDays(today, 400))
      .order("day", { ascending: true }),
      (value) => ({ rowCount: value.data?.length, status: value.error ? "error" : "ok" }), "asset-chart"),
    loadLatestPrices(session.supabase, [assetRow], session.userId),
  ]), undefined, "asset-chart");

  const summary = await perfSpan("calc.chart.basketFromAssets", () => basketFromAssets([assetRow], prices.ok ? prices.data : []), undefined, "asset-chart");
  const row = summary.rows[0];
  const live = {
    price: row?.displayCurrentPrice ?? row?.currentPrice ?? null,
    value: row?.currentValue ?? 0,
  };

  if (snapshots.error) {
    console.error(snapshots.error);
    if (!missingSchema(snapshots.error)) {
      return NextResponse.json({ error: "unavailable" }, { status: 503 });
    }
    const body = await perfSpan("calc.chart.presentNightlyChart", () => presentNightlyChart([], today, live, true), undefined, "asset-chart");
    return NextResponse.json(body);
  }

  const closes: HoldingClose[] = (snapshots.data ?? []).map((item) => ({
    assetId: item.asset_id,
    day: item.day,
    price: item.price == null ? null : toNumber(item.price),
    value: toNumber(item.value),
  }));
  const body = await perfSpan("calc.chart.presentNightlyChart", () => presentNightlyChart(closes, today, live), undefined, "asset-chart");
  const serialized = await perfSpan("chart.jsonSerialization", () => JSON.stringify(body), undefined, "asset-chart");
  return new NextResponse(serialized, { headers: { "content-type": "application/json" } });
}
