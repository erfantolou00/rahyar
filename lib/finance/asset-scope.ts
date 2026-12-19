import { isLedgerAsset } from "@/lib/finance/ledger";
import type { Allocation, Asset } from "@/lib/finance/types";

export function isExcludedAssetType(type: string): boolean {
  return type === "loan";
}

export function isInvestmentAsset(asset: Pick<Asset, "type">): boolean {
  return isLedgerAsset(asset.type);
}

export function activeAssets(assets: Asset[]): Asset[] {
  return assets.filter((asset) => !isExcludedAssetType(asset.type));
}

export function investmentAssets(assets: Asset[]): Asset[] {
  return assets.filter(isInvestmentAsset);
}

export function activeAllocations(allocations: Allocation[]): Allocation[] {
  return allocations.filter((allocation) => !isExcludedAssetType(allocation.asset_type));
}
