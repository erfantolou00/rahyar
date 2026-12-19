import { describe, expect, it } from "vitest";
import { activeAllocations, activeAssets, investmentAssets } from "@/lib/finance/asset-scope";

describe("asset scope", () => {
  it("keeps ledger and personal assets while excluding loans from active calculations", () => {
    const rows = [{ type: "stock" }, { type: "real_estate" }, { type: "loan" }] as const;
    expect(activeAssets(rows as never).map((row) => row.type)).toEqual(["stock", "real_estate"]);
    expect(investmentAssets(rows as never).map((row) => row.type)).toEqual(["stock"]);
  });

  it("excludes loan allocation bands", () => {
    const rows = [{ asset_type: "stock" }, { asset_type: "loan" }] as never[];
    expect(activeAllocations(rows).map((row) => row.asset_type)).toEqual(["stock"]);
  });
});
