import { holdingChart, historyCaption, type HoldingClose } from "@/lib/finance/book-history";
import { formatDay } from "@/lib/finance/format";

export type NightlyChart = {
  basis: "price" | "value";
  points: { label: string; value: number }[];
  note?: string;
};

export function sameOwner(assetUserId: string | null | undefined, sessionUserId: string): boolean {
  return typeof assetUserId === "string" && assetUserId.length > 0 && assetUserId === sessionUserId;
}

/** Same nightly line the basket used to build for every asset before render. */
export function presentNightlyChart(
  rows: HoldingClose[],
  today: string,
  live: { price: number | null; value: number },
  missingSchema = false,
): NightlyChart {
  const chart = holdingChart(missingSchema ? [] : rows, today, live);
  return {
    basis: chart.basis,
    points: chart.points.map((point) => ({ label: formatDay(point.at), value: point.value })),
    note: missingSchema ? historyCaption(0, true) : undefined,
  };
}
