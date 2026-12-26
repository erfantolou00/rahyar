import type { Metadata } from "next";
import { History, Layers3, ShieldCheck, Target } from "lucide-react";
import { EmptyState, Field, Notice, PageHeader, Panel, SchemaNotice, SubmitButton, errorMessage } from "@/components/chrome";
import { replaceAllocation } from "@/app/(dashboard)/allocations/actions";
import { AllocationsTable, type AllocationTableRow } from "@/components/allocations-table";
import { allocationClasses } from "@/lib/finance/allocation-class";
import { formatNumber, formatTimestamp, toNumber } from "@/lib/finance/format";
import { assetTypeLabels } from "@/lib/finance/labels";
import { readRows } from "@/lib/finance/queries";
import type { Allocation } from "@/lib/finance/types";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "تخصیص" };

export default async function AllocationsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const rows = await readRows<Allocation>(
    supabase.from("allocations").select("*").order("valid_from", { ascending: false }),
  );

  if (!rows.ok) return <SchemaNotice missing={rows.missingSchema} />;

  const openRows = rows.data.filter((row) => row.valid_to == null && row.asset_type !== "loan");
  const history = rows.data.filter((row) => row.valid_to != null && row.asset_type !== "loan");

  return (
    <div>
      <PageHeader
        title="تخصیص"
        description="بازه برای طبقهٔ تخصیص است، نه نوع ابزار. سکه و صندوق عیار هر دو در طبقهٔ طلا جمع می‌شوند. نسخهٔ قبلی حذف نمی‌شود: با ثبت محدودهٔ جدید، valid_to نسخهٔ باز همان لحظه پر می‌شود. این فرم معامله‌ای انجام نمی‌دهد."
      />
      <Notice message={errorMessage(params.error)} />
      <div className="grid gap-6">
        <section aria-label="خلاصه تخصیص" className="grid gap-3 sm:grid-cols-3">
          <div className="surface-card flex items-center gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Target className="size-5" aria-hidden /></span><div><p className="text-xs text-muted-foreground">نسخهٔ فعال</p><p className="numeric mt-1 text-xl font-bold">{openRows.length.toLocaleString("fa-IR")}</p></div></div>
          <div className="surface-card flex items-center gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Layers3 className="size-5" aria-hidden /></span><div><p className="text-xs text-muted-foreground">طبقهٔ پوشش‌داده‌شده</p><p className="numeric mt-1 text-xl font-bold">{new Set(openRows.map((row) => row.asset_type)).size.toLocaleString("fa-IR")}</p></div></div>
          <div className="surface-card flex items-center gap-3 p-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><History className="size-5" aria-hidden /></span><div><p className="text-xs text-muted-foreground">نسخهٔ بسته‌شده</p><p className="numeric mt-1 text-xl font-bold">{history.length.toLocaleString("fa-IR")}</p></div></div>
        </section>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid gap-4">
          <Panel title="نسخهٔ جاری">
            {openRows.length === 0 ? (
              <EmptyState>محدودهٔ بازی تعریف نشده است.</EmptyState>
            ) : (
              <AllocationTable rows={openRows} />
            )}
          </Panel>
          <Panel title="نسخه‌های بسته‌شده">
            {history.length === 0 ? (
              <EmptyState>سابقه‌ای هنوز بسته نشده است.</EmptyState>
            ) : (
              <AllocationTable rows={history} />
            )}
          </Panel>
        </div>
        <Panel title="نسخهٔ جدید">
          <div className="mb-4 rounded-xl border border-primary/15 bg-secondary/60 p-3 text-sm leading-6 text-secondary-foreground"><div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden /><p>ثبت نسخهٔ جدید فقط بازهٔ تخصیص را تغییر می‌دهد و هیچ معامله‌ای در دفتر ایجاد نمی‌کند.</p></div></div>
          <form action={replaceAllocation} className="grid gap-3">
            <Field label="طبقه تخصیص">
              <select name="asset_type" required className="field-input">
                {allocationClasses.filter((type) => type !== "loan").map((type) => (
                  <option key={type} value={type}>
                    {assetTypeLabels[type]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="حداقل درصد">
              <input name="min_percent" required inputMode="decimal" dir="ltr" className="field-input text-left" />
            </Field>
            <Field label="حداکثر درصد">
              <input name="max_percent" required inputMode="decimal" dir="ltr" className="field-input text-left" />
            </Field>
            <Field label="نسخهٔ فرمول">
              <input name="formula_version" required defaultValue="v1" maxLength={40} dir="ltr" className="field-input text-left" />
            </Field>
            <SubmitButton>بستن نسخهٔ قبلی و ثبت جدید</SubmitButton>
          </form>
        </Panel>
        </div>
      </div>
    </div>
  );
}

function AllocationTable({ rows }: { rows: Allocation[] }) {
  const tableRows: AllocationTableRow[] = rows.map((row) => ({
    id: row.id,
    typeLabel: assetTypeLabels[row.asset_type],
    minLabel: formatNumber(toNumber(row.min_percent), 2),
    minValue: toNumber(row.min_percent),
    maxLabel: formatNumber(toNumber(row.max_percent), 2),
    maxValue: toNumber(row.max_percent),
    formula: row.formula_version,
    fromLabel: formatTimestamp(row.valid_from),
    fromValue: row.valid_from,
    toLabel: row.valid_to ? formatTimestamp(row.valid_to) : "باز",
    toValue: row.valid_to,
  }));
  return <AllocationsTable rows={tableRows} />;
}
