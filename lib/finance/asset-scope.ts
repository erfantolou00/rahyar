import type { Allocation, Asset } from "@/lib/finance/types";

export function isExcludedAssetType(type: string): boolean {
  return type === "loan";
}

export function activeAssets(assets: Asset[]): Asset[] {
  return assets.filter((asset) => !isExcludedAssetType(asset.type));
}

export function activeAllocations(allocations: Allocation[]): Allocation[] {
  return allocations.filter((allocation) => !isExcludedAssetType(allocation.asset_type));
}
