import { describe, expect, it } from "vitest";
import { presentNightlyChart, sameOwner } from "@/lib/finance/holding-chart";

describe("sameOwner", () => {
  it("accepts only the signed-in user's asset", () => {
    expect(sameOwner("user-1", "user-1")).toBe(true);
    expect(sameOwner("user-2", "user-1")).toBe(false);
    expect(sameOwner(null, "user-1")).toBe(false);
    expect(sameOwner(undefined, "user-1")).toBe(false);
    expect(sameOwner("", "user-1")).toBe(false);
  });
});

describe("presentNightlyChart", () => {
  it("keeps nightly prices and overlays the live point for one asset", () => {
    const chart = presentNightlyChart(
      [
        { day: "2026-11-16", assetId: "a", price: 10, value: 100 },
        { day: "2026-11-15", assetId: "a", price: 8, value: 80 },
      ],
      "2026-11-17",
      { price: 12, value: 120 },
    );
    expect(chart.basis).toBe("price");
    expect(chart.points.map((point) => point.value)).toEqual([8, 10, 12]);
    expect(chart.points.every((point) => point.label.length > 0)).toBe(true);
    expect(chart.note).toBeUndefined();
  });

  it("explains a missing table and still marks today from the live value", () => {
    const chart = presentNightlyChart([], "2026-11-17", { price: null, value: 130 }, true);
    expect(chart.note).toContain("پایگاه");
    expect(chart.points.map((point) => point.value)).toEqual([130]);
    expect(chart.basis).toBe("value");
  });
});
