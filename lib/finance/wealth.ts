import { isLedgerAsset } from "@/lib/finance/ledger";
import { buildBasket, type BasketRow, type BasketSummary } from "@/lib/finance/portfolio";
import { toNumber } from "@/lib/finance/format";
import type { Database } from "@/lib/supabase/database.types";

export type PersonalWealthItem = Database["public"]["Tables"]["personal_wealth_items"]["Row"];

export type WealthSummary = {
  investments: BasketSummary;
  investmentValueComplete: boolean;
  investmentProfitComplete: boolean;
  personalPropertyValue: number | null;
  personalAssets: number | null;
  liabilities: number | null;
  netWorth: number | null;
};

export function summarizeWealth(rows: BasketRow[], items: PersonalWealthItem[] | null = null): WealthSummary {
  const investments = rows.filter((row) => isLedgerAsset(row.type));
  const property = rows.filter((row) => row.type === "real_estate");
  const propertyValues = property.map((row) => row.currentValue);
  const propertyValue = propertyValues.some((value) => value == null)
    ? null
    : propertyValues.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const manualAssets = items?.filter((item) => item.kind !== "liability").reduce((sum, item) => sum + toNumber(item.amount), 0) ?? null;
  const liabilities = items?.filter((item) => item.kind === "liability").reduce((sum, item) => sum + toNumber(item.amount), 0) ?? null;
  const personalAssets = propertyValue == null || manualAssets == null ? null : propertyValue + manualAssets;
  const investmentValueComplete = investments.every((row) => row.currentValue != null);
  const investmentBasket = buildBasket(investments);

  return {
    investments: investmentBasket,
    investmentValueComplete,
    investmentProfitComplete: investments.length > 0 && investments.every((row) => row.cost != null && row.absolute != null),
    personalPropertyValue: propertyValue,
    personalAssets,
    liabilities,
    netWorth: investmentValueComplete && personalAssets != null && liabilities != null ? investmentBasket.totalValue + personalAssets - liabilities : null,
  };
}
