import { describe, expect, it } from "vitest";
import { chartCacheKey, loadCachedChart, peekReadyChart, resetChartCache } from "@/lib/finance/chart-cache";

describe("nightly chart cache", () => {
  it("starts empty so the basket list does not carry chart history", () => {
    resetChartCache();
    expect(peekReadyChart(chartCacheKey("asset", "1"))).toBeUndefined();
  });

  it("loads one asset once, including a second open of the same mark", async () => {
    resetChartCache();
    const key = chartCacheKey("asset", "100");
    let calls = 0;
    const load = () => {
      calls += 1;
      return Promise.resolve({ basis: "price" as const, points: [{ label: "a", value: 1 }] });
    };
    const first = loadCachedChart(key, load);
    const during = loadCachedChart(key, load);
    expect(during).toBe(first);
    await first;
    await loadCachedChart(key, load);
    expect(calls).toBe(1);
    expect(peekReadyChart(key)).toEqual({ basis: "price", points: [{ label: "a", value: 1 }] });
  });

  it("loads again for another asset and after a failed read", async () => {
    resetChartCache();
    let calls = 0;
    await expect(
      loadCachedChart("asset:1", () => {
        calls += 1;
        return Promise.reject(new Error("chart"));
      }),
    ).rejects.toThrow("chart");
    await loadCachedChart("asset:1", () => {
      calls += 1;
      return Promise.resolve("ready");
    });
    await loadCachedChart("other:1", () => {
      calls += 1;
      return Promise.resolve("other");
    });
    expect(calls).toBe(3);
  });
});
