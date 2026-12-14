import { describe, expect, it } from "vitest";
import { basketFromAssets, latestPriceViewPlan } from "@/lib/finance/queries";
import type { Asset, Price } from "@/lib/finance/types";

function asset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: "1",
    user_id: "user",
    type: "stock",
    symbol: "فولاد",
    quantity: 10,
    avg_buy_price: 100,
    target_min_weight: null,
    target_max_weight: null,
    risk_level: null,
    manual_value: 1,
    price_unit: "rial",
    allocation_class: "stock",
    allocation_class_source: "auto",
    acquired_on: null,
    created_at: "2026-09-29T00:00:00Z",
    updated_at: "2026-09-29T00:00:00Z",
    ...overrides,
  };
}

function quote(overrides: Partial<Price> = {}): Price {
  return {
    id: "p",
    user_id: "user",
    asset_type: "stock",
    symbol: "فولاد",
    price: 150,
    source: "test",
    timestamp: "2026-09-29T00:00:00Z",
    ...overrides,
  };
}

describe("latestPriceViewPlan", () => {
  it("uses a successful view and falls back only when the view is missing", () => {
    expect(latestPriceViewPlan({ ok: true, data: [] })).toBe("use");
    expect(latestPriceViewPlan({ ok: false, missingSchema: true })).toBe("fallback");
    expect(latestPriceViewPlan({ ok: false, missingSchema: false })).toBe("fail");
  });
});

describe("basketFromAssets", () => {
  it("prices a listed share from the quote and ignores the manual figure", () => {
    const summary = basketFromAssets([asset()], [quote()]);
    const row = summary.rows[0];
    expect(row?.displayCurrentPrice).toBe(150);
    expect(row?.currentPrice).toBe(150);
    expect(row?.priceOrigin).toBe("live");
    expect(row?.currentValue).toBe(1500);
  });

  it("keeps a manual gold price when a live quote is also present", () => {
    const summary = basketFromAssets(
      [asset({
        id: "g",
        type: "gold",
        symbol: "طلا",
        quantity: 2,
        avg_buy_price: 50,
        manual_value: 80,
        allocation_class: "gold",
      })],
      [quote({ id: "gold", asset_type: "gold", symbol: "GOLD18", price: 9_000_000 })],
    );
    const row = summary.rows[0];
    expect(row?.displayCurrentPrice).toBe(80);
    expect(row?.priceOrigin).toBe("manual");
    expect(row?.currentValue).toBe(160);
  });
});
