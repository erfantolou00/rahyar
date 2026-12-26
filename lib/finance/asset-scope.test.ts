import { describe, expect, it } from "vitest";
import { activeAllocations, activeAssets } from "@/lib/finance/asset-scope";

describe("asset scope", () => {
  it("keeps all supported assets while excluding loans from active calculations", () => {
    const rows = [{ type: "stock" }, { type: "real_estate" }, { type: "loan" }] as const;
    expect(activeAssets(rows as never).map((row) => row.type)).toEqual(["stock", "real_estate"]);
  });

  it("excludes loan allocation bands", () => {
    const rows = [{ asset_type: "stock" }, { asset_type: "loan" }] as never[];
    expect(activeAllocations(rows).map((row) => row.asset_type)).toEqual(["stock"]);
  });
});
