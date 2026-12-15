import { MacroPanel } from "@/components/macro-panel";
import { presentMacro } from "@/lib/finance/macro/present";
import { readRows } from "@/lib/finance/queries";
import type { MacroIndicatorRow } from "@/lib/finance/types";
import { createClient } from "@/lib/supabase/server";

export async function OverviewMacroSection() {
  const supabase = await createClient();
  const result = await readRows<Pick<MacroIndicatorRow, "indicator" | "value" | "date" | "source">>(
    supabase.from("macro_indicators").select("indicator,value,date,source").order("date", { ascending: false }),
    "db.macro_indicators",
  );
  const macro = result.ok ? presentMacro(result.data) : null;

  return (
    <MacroPanel
      cards={macro?.cards ?? []}
      empty={macro?.empty ?? false}
      schemaIssue={result.ok ? null : result.missingSchema}
    />
  );
}
