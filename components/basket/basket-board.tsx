"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import {
  Banknote,
  Bitcoin,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  CircleDollarSign,
  Coins,
  House,
  Info,
  Landmark,
  Search,
} from "lucide-react";
import { createAsset, deleteAsset, updateAsset } from "@/app/(dashboard)/basket/actions";
import { AssetDetailDialog } from "@/components/basket/asset-detail-dialog";
import { AssetFields } from "@/components/basket/asset-fields";
import { FundamentalsLoader } from "@/components/basket/fundamentals-loader";
import { HoldingGrowthDialog } from "@/components/holding-growth-dialog";
import { emptyAssetValues, type AssetFormValues } from "@/lib/finance/basket-fields";
import type { PresentedMark, PresentedRow, ValueTone } from "@/lib/finance/basket-view";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const toneClass: Record<ValueTone, string> = {
  up: "text-ok",
  down: "text-danger",
  flat: "text-foreground",
  empty: "text-muted-foreground",
};

export function BasketBoard({
  marks,
  rows,
  totalValue,
  totalAbsolute,
  totalPercent,
  totalTone,
}: {
  marks: PresentedMark[];
  rows: PresentedRow[];
  totalValue: string;
  totalAbsolute: string;
  totalPercent: string;
  totalTone: ValueTone;
}) {
  const [editing, setEditing] = useState<PresentedRow | null>(null);
  const [removing, setRemoving] = useState<PresentedRow | null>(null);
  const [growth, setGrowth] = useState<PresentedRow | null>(null);
  const [detail, setDetail] = useState<PresentedRow | null>(null);
  const [tab, setTab] = useState<"holdings" | "fundamentals">("holdings");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | "market" | "property">("all");
  const categoryRows = rows.filter((row) => {
    if (category === "market") return row.values.type !== "real_estate";
    if (category === "property") return row.values.type === "real_estate";
    return true;
  });
  const filteredRows = categoryRows.filter((row) => row.cells.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));

  return (
    <div className="grid gap-4">
      <section aria-label="ارزش و بازده سبد" className="portfolio-hero grid gap-5 overflow-hidden rounded-[1.5rem] p-5 sm:grid-cols-[minmax(0,1.2fr)_minmax(18rem,.8fr)] sm:items-center sm:p-7">
        <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">ارزش فعلی دارایی‌ها</p>
          <p className="numeric mt-2 break-words text-3xl font-bold tracking-tight text-white sm:text-4xl">{totalValue}</p>
        </div>
        <div className="grid grid-cols-[minmax(0,7fr)_minmax(0,3fr)] gap-2">
          <div className="min-w-0 rounded-2xl border border-white/10 bg-white/10 px-3 py-3">
            <p className="text-[11px] text-muted-foreground">سود و زیان سبد</p>
            <p className={`numeric mt-1 break-words text-sm font-bold text-white ${toneClass[totalTone]}`}>{totalAbsolute}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-white/10 bg-white/10 px-3 py-3">
            <p className="text-[11px] text-muted-foreground">تغییر نسبت به بهای خرید</p>
            <p className={`numeric mt-1 text-sm font-bold text-white ${toneClass[totalTone]}`}>{totalPercent}</p>
          </div>
        </div>
      </section>

      <section aria-label="قیمت‌های بازار" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {marks.filter((mark) => mark.title !== "بیت‌کوین").map((mark) => (
          <article key={mark.title} className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-[0_8px_24px_-24px_rgb(23_37_31_/_45%)]">
            <p className="truncate text-xs font-medium text-muted-foreground sm:text-sm">{mark.title}</p>
            <div className="min-w-0 text-left">
              <p className="numeric truncate text-sm font-semibold">{mark.price}</p>
              {mark.stale ? <p className="truncate text-[10px] text-warn">{mark.updatedLabel}</p> : null}
            </div>
          </article>
        ))}
      </section>

      <section aria-label="فهرست دارایی‌ها" className="grid gap-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 sm:w-64">
              <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input
                type="search"
                aria-label="جست‌وجو در دارایی‌ها"
                placeholder="جست‌وجوی دارایی"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="field-input placeholder:pr-8 text-right placeholder:text-right"
              />
            </div>
            <Dialog>
              <DialogTrigger render={<Button type="button" className="w-full sm:w-auto" />}>افزودن دارایی</DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>دارایی جدید</DialogTitle>
                  <DialogDescription>
                    مبنای قیمت را ریال یا دلار انتخاب کنید. موجودی را بعد از ساخت، از خود کارت کم و زیاد کنید.
                  </DialogDescription>
                </DialogHeader>
                <AssetEditor action={createAsset} values={emptyAssetValues()} submitLabel="افزودن به سبد" />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <div className="surface-card flex flex-wrap items-center justify-between gap-3 p-2.5">
          <div className="flex gap-1" role="tablist" aria-label="نمای سبد">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "holdings"}
            aria-controls="holdings-panel"
            onClick={() => setTab("holdings")}
            className={tab === "holdings" ? "nav-item-active min-h-10 rounded-xl px-4 text-sm font-semibold" : "min-h-10 rounded-xl px-4 text-sm text-muted-foreground hover:bg-muted"}
          >
            همهٔ دارایی‌ها
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "fundamentals"}
            aria-controls="fundamentals-panel"
            onClick={() => setTab("fundamentals")}
            className={tab === "fundamentals" ? "nav-item-active min-h-10 rounded-xl px-4 text-sm font-semibold" : "min-h-10 rounded-xl px-4 text-sm text-muted-foreground hover:bg-muted"}
          >
            تحلیل بنیادی
          </button>
          </div>
          <p className="px-2 text-xs text-muted-foreground">{categoryRows.length.toLocaleString("fa-IR")} مورد</p>
        </div>

      {tab === "holdings" ? (
        <div aria-label="دستهٔ دارایی" className="flex flex-wrap gap-2">
          {([
            ["all", "همهٔ دارایی‌ها"],
            ["market", "دارایی‌های بازار"],
            ["property", "ملک"],
          ] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)}
              className={category === value ? "nav-item-active min-h-10 rounded-xl px-4 text-sm font-semibold" : "min-h-10 rounded-xl px-4 text-sm text-muted-foreground hover:bg-muted"}>
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div id="fundamentals-panel" role="tabpanel" hidden={tab !== "fundamentals"} className="grid gap-4">
        <FundamentalsLoader enabled={tab === "fundamentals"} />
      </div>

      <div id="holdings-panel" role="tabpanel" hidden={tab !== "holdings"}>
        {categoryRows.length === 0 ? (
          <p className="surface-card text-sm leading-7 text-muted-foreground">در این دسته موردی ثبت نشده است.</p>
        ) : filteredRows.length === 0 ? (
          <p className="surface-card text-sm leading-7 text-muted-foreground">دارایی‌ای با این نام پیدا نشد.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {filteredRows.map((row) => (
              <li key={row.id} className={`surface-card group min-w-0 rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lg sm:p-5 ${holdingSurface(row)}`}>
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <HoldingIcon row={row} />
                      <p className="truncate text-base font-bold">{row.cells.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`جزئیات ${row.cells.name}`}
                    onClick={() => setDetail(row)}
                    className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <Info className="size-[18px]" aria-hidden />
                  </button>
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">ارزش فعلی</p>
                    <p className="numeric mt-1 break-words text-lg font-bold tracking-tight">{row.cells.currentValue}</p>
                  </div>
                  <div className="shrink-0 text-end">
                    <p className="text-xs text-muted-foreground">بازده</p>
                    <p className={`numeric mt-1 text-sm font-bold ${toneClass[row.tone]}`}>{row.cells.percent}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-2.5 text-xs">
                  <div>
                    <p className="text-muted-foreground">موجودی</p>
                    <p className="numeric mt-1 font-semibold">{row.cells.quantity}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-muted-foreground">قیمت فعلی</p>
                    <p className="numeric mt-1 font-semibold">{row.cells.currentPrice}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/70 pt-2 text-[11px]">
                  <p className="shrink-0 text-muted-foreground">وزن در سبد <span className="numeric font-medium">{row.cells.weight}</span></p>
                  <p className={row.stale ? "truncate text-warn" : "truncate text-muted-foreground"}>
                    {row.updatedLabel ?? ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      </section>

      <AssetDetailDialog
        row={detail}
        onClose={() => setDetail(null)}
        onEdit={(row) => {
          setDetail(null);
          setEditing(row);
        }}
        onRemove={(row) => {
          setDetail(null);
          setRemoving(row);
        }}
        onGrowth={(row) => {
          setDetail(null);
          setGrowth(row);
        }}
      />

      <Dialog open={editing != null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ویرایش دارایی</DialogTitle>
            <DialogDescription>نام، قیمت دستی و طبقهٔ تخصیص از اینجا عوض می‌شود.</DialogDescription>
          </DialogHeader>
          {editing ? (
            <AssetEditor
              key={editing.id}
              action={updateAsset}
              values={editing.values}
              id={editing.id}
              submitLabel="ذخیره"
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <HoldingGrowthDialog row={growth} onClose={() => setGrowth(null)} />

      <Dialog open={removing != null} onOpenChange={(open) => !open && setRemoving(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>حذف دارایی</DialogTitle>
            <DialogDescription>
              {removing ? `«${removing.cells.name}» و تراکنش‌های وابستهٔ آن حذف می‌شوند.` : ""}
            </DialogDescription>
          </DialogHeader>
          {removing ? (
            <form action={deleteAsset}>
              <input type="hidden" name="id" value={removing.id} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setRemoving(null)}>
                  انصراف
                </Button>
                <Button type="submit" variant="destructive">
                  حذف
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function holdingSurface(row: PresentedRow): string {
  const kind = row.values.allocation_class.toLowerCase();
  if (["gold", "coin"].includes(kind)) return "holding-surface-gold";
  if (["usd", "cash"].includes(kind)) return "holding-surface-currency";
  if (kind === "crypto") return "holding-surface-crypto";
  if (["stock", "fund"].includes(kind)) return "holding-surface-equity";
  return "";
}

function HoldingIcon({ row }: { row: PresentedRow }) {
  const kind = row.values.allocation_class.toLowerCase();
  const type = row.values.type;
  const className = `size-4 shrink-0 ${
    ["gold", "coin"].includes(kind) || type === "gold" || type === "coin"
      ? "text-amber-700"
      : ["usd", "cash"].includes(kind) || type === "usd" || type === "cash"
        ? "text-emerald-700"
        : kind === "crypto" || type === "crypto"
          ? "text-orange-700"
          : kind === "stock" || type === "stock"
            ? "text-slate-700"
            : "text-muted-foreground"
  }`;

  if (kind === "crypto" || type === "crypto") return <Bitcoin className={className} aria-hidden />;
  if (["gold", "coin"].includes(kind) || type === "gold" || type === "coin") return <Coins className={className} aria-hidden />;
  if (type === "cash") return <Banknote className={className} aria-hidden />;
  if (kind === "usd" || type === "usd") return <CircleDollarSign className={className} aria-hidden />;
  if (kind === "stock" || type === "stock") return <ChartNoAxesCombined className={className} aria-hidden />;
  if (type === "fund") return <BriefcaseBusiness className={className} aria-hidden />;
  if (type === "loan") return <Landmark className={className} aria-hidden />;
  if (type === "real_estate") return <House className={className} aria-hidden />;
  return <BriefcaseBusiness className={className} aria-hidden />;
}

function AssetEditor({
  action,
  values,
  submitLabel,
  id,
}: {
  action: (formData: FormData) => void | Promise<void>;
  values: AssetFormValues;
  submitLabel: string;
  id?: string;
}) {
  return (
    <form action={action} className="grid gap-4">
      {id ? <input type="hidden" name="id" value={id} /> : null}
      <AssetFields values={values} mode={id ? "edit" : "create"} />
      <DialogFooter>
        <SaveButton>{submitLabel}</SaveButton>
      </DialogFooter>
    </form>
  );
}

function SaveButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "در حال ذخیره..." : children}
    </Button>
  );
}

