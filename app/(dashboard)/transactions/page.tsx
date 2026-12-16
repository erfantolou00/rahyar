import type { Metadata } from "next";
import { EmptyState, Field, Notice, PageHeader, Panel, SchemaNotice, SubmitButton, errorMessage } from "@/components/chrome";
import { createTransaction } from "@/app/(dashboard)/transactions/actions";
import { LedgerPanel } from "@/components/transactions/ledger-panel";
import { TransactionsTable } from "@/components/transactions-table";
import { ArrowDownLeft, ArrowUpRight, Clock3, ReceiptText } from "lucide-react";
import { formatDay, formatNumber, toNumber } from "@/lib/finance/format";
import { transactionTypeLabels } from "@/lib/finance/labels";
import { loadLedger, readRows } from "@/lib/finance/queries";
import { entryTypes, type Asset, type Transaction } from "@/lib/finance/types";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "تراکنش‌ها" };

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const [transactions, assets, ledger] = await Promise.all([
    readRows<Transaction>(supabase.from("transactions").select("*").order("date", { ascending: false })),
    readRows<Asset>(supabase.from("assets").select("*").order("symbol", { ascending: true })),
    loadLedger(supabase),
  ]);

  if (!transactions.ok) return <SchemaNotice missing={transactions.missingSchema} />;
  if (!assets.ok) return <SchemaNotice missing={assets.missingSchema} />;

  const symbols = new Map(assets.data.map((asset) => [asset.id, asset.symbol]));
  const buyCount = transactions.data.filter((row) => row.type === "buy").length;
  const sellCount = transactions.data.filter((row) => row.type === "sell").length;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid gap-5">
      <PageHeader title="دفتر تراکنش‌ها" description="ثبت و مرور خرید، فروش و جریان‌های نقدی دارایی‌ها." />
      <Notice message={errorMessage(params.error)} />

      <section aria-label="خلاصهٔ دفتر" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <SummaryCard icon={<ReceiptText aria-hidden />} label="ثبت‌های دفتر" value={transactions.data.length} />
        <SummaryCard icon={<ArrowDownLeft aria-hidden />} label="خریدها" value={buyCount} tone="text-ok" />
        <SummaryCard icon={<ArrowUpRight aria-hidden />} label="فروش‌ها" value={sellCount} tone="text-danger" />
        <SummaryCard
          icon={<Clock3 aria-hidden />}
          label="آخرین فعالیت"
          value={transactions.data[0] ? formatDay(transactions.data[0].date) : "—"}
          compact
        />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(18rem,.78fr)_minmax(0,1.55fr)]">
        <section className="surface-card grid gap-4">
          <header>
            <p className="section-kicker">ثبت در دفتر</p>
            <h2 className="mt-1 text-lg font-bold">تراکنش جدید</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">اطلاعات معامله را وارد کن تا موجودی از مسیر دفتر به‌روزرسانی شود.</p>
          </header>
          {assets.data.length === 0 ? (
            <EmptyState>اول یک دارایی ثبت کنید.</EmptyState>
          ) : (
            <form action={createTransaction} className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="دارایی">
                  <select name="asset_id" required className="field-input">
                    {assets.data.map((asset) => (
                      <option key={asset.id} value={asset.id}>{asset.symbol}</option>
                    ))}
                  </select>
                </Field>
                <Field label="نوع عملیات">
                  <select name="type" required className="field-input">
                    {entryTypes.map((type) => (
                      <option key={type} value={type}>{transactionTypeLabels[type]}</option>
                    ))}
                  </select>
                </Field>
                <Field label="مقدار">
                  <input name="qty" required inputMode="decimal" dir="ltr" className="field-input text-left" />
                </Field>
                <Field label="قیمت هر واحد">
                  <input name="price" required inputMode="decimal" dir="ltr" className="field-input text-left" />
                </Field>
              </div>
              <Field label="تاریخ معامله">
                <input name="date" type="date" required defaultValue={today} dir="ltr" className="field-input text-left" />
              </Field>
              <Field label="یادداشت (اختیاری)">
                <textarea name="note" maxLength={500} rows={3} className="field-input" />
              </Field>
              <SubmitButton>ثبت در دفتر</SubmitButton>
            </form>
          )}
        </section>

        <Panel title="فعالیت‌های دفتر">
          <p className="mb-4 text-xs text-muted-foreground">جدیدترین تراکنش‌ها در ابتدا نمایش داده می‌شوند.</p>
          {transactions.data.length === 0 ? (
            <EmptyState>تراکنشی ثبت نشده است.</EmptyState>
          ) : (
            <TransactionsTable
              rows={transactions.data.map((row) => ({
                id: row.id,
                dateLabel: formatDay(row.date),
                dateValue: row.date,
                asset: symbols.get(row.asset_id) ?? "—",
                type: row.type,
                typeLabel: transactionTypeLabels[row.type],
                qtyLabel: formatNumber(toNumber(row.qty)),
                qtyValue: toNumber(row.qty),
                priceLabel: formatNumber(toNumber(row.price)),
                priceValue: toNumber(row.price),
                note: row.note || "—",
              }))}
            />
          )}
        </Panel>
      </div>

      <section aria-label="حساب‌ها و انتقال بین حساب‌ها">
        <LedgerPanel
          ready={ledger.ready}
          accounts={ledger.accounts.map((account) => ({
            id: account.id,
            name: account.name,
            kind: account.kind,
            currency: account.currency,
          }))}
          positions={ledger.positions.map((position) => ({
            accountId: position.account_id,
            assetId: position.asset_id,
            name: symbols.get(position.asset_id) ?? "",
            quantity: toNumber(position.quantity),
          }))}
          holdings={assets.data.map((asset) => ({
            id: asset.id,
            name: asset.symbol,
            currency: asset.price_unit === "usd" ? "usd" : "rial",
          }))}
        />
      </section>
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone = "text-foreground",
  compact = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  tone?: string;
  compact?: boolean;
}) {
  return (
    <article className="surface-card flex min-w-0 items-center gap-3 p-3 sm:p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-4">{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className={`numeric mt-1 truncate font-bold ${compact ? "text-sm" : "text-lg"} ${tone}`}>
          {typeof value === "number" ? value.toLocaleString("fa-IR") : value}
        </p>
      </div>
    </article>
  );
}
