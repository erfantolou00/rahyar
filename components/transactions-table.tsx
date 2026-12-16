"use client";

import { SideBadge } from "@/components/dashboard/side-badge";
import { SortableTable } from "@/components/sortable-table";
import type { TransactionType } from "@/lib/finance/types";

export type TransactionTableRow = {
  id: string;
  dateLabel: string;
  dateValue: string;
  asset: string;
  type: TransactionType;
  typeLabel: string;
  qtyLabel: string;
  qtyValue: number;
  priceLabel: string;
  priceValue: number;
  note: string;
};

const bleed = "-mx-4 -mb-4 overflow-x-auto border-t border-line";

export function TransactionsTable({ rows }: { rows: TransactionTableRow[] }) {
  return (
    <>
      <ul className="grid gap-3 sm:hidden" aria-label="فهرست تراکنش‌ها؛ جدیدترین ابتدا">
        {rows.map((row) => (
          <li key={row.id} className="surface-card surface-card-compact grid gap-3">
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{row.asset}</p>
                <time dateTime={row.dateValue} className="numeric mt-1 block text-xs text-muted-foreground">
                  {row.dateLabel}
                </time>
              </div>
              <SideBadge side={row.type} label={row.typeLabel} />
            </div>
            <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">مقدار</dt>
                <dd className="numeric mt-1 break-words font-medium">{row.qtyLabel}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">قیمت</dt>
                <dd className="numeric mt-1 break-words font-medium">{row.priceLabel}</dd>
              </div>
            </dl>
            {row.note !== "—" ? (
              <p className="border-t border-line pt-3 text-sm leading-6 text-muted-foreground">
                <span className="ml-1 text-xs">یادداشت:</span>{row.note}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="hidden sm:block">
        <SortableTable
          rows={rows}
          rowKey={(row) => row.id}
          minWidth="40rem"
          className={bleed}
          columns={[
            {
              key: "date",
              label: "تاریخ",
              numeric: true,
              sortValue: (row) => row.dateValue,
              render: (row) => row.dateLabel,
            },
            {
              key: "asset",
              label: "دارایی",
              sortValue: (row) => row.asset,
              render: (row) => <span className="numeric">{row.asset}</span>,
            },
            {
              key: "type",
              label: "نوع",
              sortValue: (row) => row.typeLabel,
              render: (row) => <SideBadge side={row.type} label={row.typeLabel} />,
            },
            {
              key: "qty",
              label: "مقدار",
              numeric: true,
              sortValue: (row) => row.qtyValue,
              render: (row) => <span className="numeric">{row.qtyLabel}</span>,
            },
            {
              key: "price",
              label: "قیمت",
              numeric: true,
              sortValue: (row) => row.priceValue,
              render: (row) => <span className="numeric">{row.priceLabel}</span>,
            },
            {
              key: "note",
              label: "یادداشت",
              sortValue: (row) => row.note,
              render: (row) => row.note,
            },
          ]}
        />
      </div>
    </>
  );
}
