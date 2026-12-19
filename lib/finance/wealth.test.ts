import { describe, expect, it } from "vitest";
import { buildBasket, type BasketPosition } from "@/lib/finance/portfolio";
import { summarizeWealth } from "@/lib/finance/wealth";

function position(id: string, type: BasketPosition["type"], currentPrice: number | null): BasketPosition {
  return { id, name: id, type, quantity: 2, avgBuyPrice: 50, currentPrice };
}

describe("summarizeWealth", () => {
  it("computes net worth once from investment, property, other assets, receivables and liabilities", () => {
    const rows = buildBasket([position("stock", "stock", 100), position("property", "real_estate", 500), position("loan", "loan", 900)]).rows;
    const item = (id: string, kind: "asset" | "receivable" | "liability", amount: number) => ({ id, user_id: "u", kind, name: id, amount, created_at: "2026-01-01" });
    const result = summarizeWealth(rows, [item("other", "asset", 80), item("due", "receivable", 50), item("debt", "liability", 30)]);
    expect(result.personalAssets).toBe(1130);
    expect(result.liabilities).toBe(30);
    expect(result.netWorth).toBe(1300);
    expect(result.investments.totalValue).toBe(200);
  });

  it("does not claim net worth when personal records cannot be loaded or prices are missing", () => {
    expect(summarizeWealth(buildBasket([position("stock", "stock", 100)]).rows, null).netWorth).toBeNull();
    expect(summarizeWealth(buildBasket([position("property", "real_estate", null)]).rows, []).netWorth).toBeNull();
  });
  it("separates investments and property while excluding loans", () => {
    const legacy = buildBasket([
      position("stock", "stock", 100),
      position("cash", "cash", 10),
      position("property", "real_estate", 500),
      position("loan", "loan", 50),
    ]);
    const summary = summarizeWealth(legacy.rows);
    expect(legacy.totalValue).toBe(1220);
    expect(summary.investments.totalValue).toBe(220);
    expect(summary.investments.totalAbsolute).toBe(20);
    expect(summary.personalPropertyValue).toBe(1000);
    expect(legacy.rows.some((row) => row.type === "loan")).toBe(false);
    expect(summary.investmentValueComplete).toBe(true);
    expect(summary.investmentProfitComplete).toBe(true);
  });

  it("marks missing prices instead of presenting partial totals as complete", () => {
    const summary = summarizeWealth(buildBasket([
      position("stock", "stock", null),
      position("property", "real_estate", null),
    ]).rows);
    expect(summary.investmentValueComplete).toBe(false);
    expect(summary.investmentProfitComplete).toBe(false);
    expect(summary.personalPropertyValue).toBeNull();
  });
});
