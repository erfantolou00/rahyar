"use client";

import { SideBadge } from "@/components/dashboard/side-badge";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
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

const rowHeight = 44;
const overscan = 6;

export function TransactionsTable({ rows }: { rows: TransactionTableRow[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(420);
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" } | null>(null);
  useEffect(() => {
    if (scroller.current) setViewportHeight(scroller.current.clientHeight);
  }, []);
  const columns = useMemo(() => [
    { key: "date", label: "تاریخ", numeric: true, value: (row: TransactionTableRow) => row.dateValue },
    { key: "asset", label: "دارایی", numeric: false, value: (row: TransactionTableRow) => row.asset },
    { key: "type", label: "نوع", numeric: false, value: (row: TransactionTableRow) => row.typeLabel },
    { key: "qty", label: "مقدار", numeric: true, value: (row: TransactionTableRow) => row.qtyValue },
    { key: "price", label: "قیمت", numeric: true, value: (row: TransactionTableRow) => row.priceValue },
    { key: "note", label: "یادداشت", numeric: false, value: (row: TransactionTableRow) => row.note },
  ], []);
  const sorted = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((item) => item.key === sort.key);
    if (!column) return rows;
    return [...rows].sort((a, b) => {
      const left = column.value(a);
      const right = column.value(b);
      const result = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), "fa");
      return sort.direction === "asc" ? result : -result;
    });
  }, [columns, rows, sort]);
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const visible = sorted.slice(first, first + visibleCount);
  const topSpace = first * rowHeight;
  const bottomSpace = Math.max(0, (sorted.length - first - visible.length) * rowHeight);

  return (
    <>
      <ul className="grid max-h-[34rem] gap-3 overflow-y-auto sm:hidden" aria-label="فهرست تراکنش‌ها؛ جدیدترین ابتدا">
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
      <div
        ref={scroller}
        onScroll={(event) => {
          setScrollTop(event.currentTarget.scrollTop);
          setViewportHeight(event.currentTarget.clientHeight);
        }}
        className="-mx-4 -mb-4 hidden overflow-auto border-t border-line sm:absolute sm:inset-x-4 sm:bottom-4 sm:top-24 sm:block"
        aria-label="جدول فعالیت‌های دفتر"
      >
        <table className="w-full h-96 border-collapse text-sm" style={{ minWidth: "40rem", tableLayout: "fixed" }}>
          <thead className="sticky top-0 z-10">
            <tr>
              {columns.map((column) => {
                const active = sort?.key === column.key ? sort.direction : null;
                const Icon = active === "asc" ? ArrowUp : active === "desc" ? ArrowDown : ArrowUpDown;
                return (
                  <th key={column.key} scope="col" aria-sort={active === "asc" ? "ascending" : active === "desc" ? "descending" : "none"}>
                    <button
                      type="button"
                      onClick={() => setSort((current) => {
                        if (!current || current.key !== column.key) return { key: column.key, direction: column.numeric ? "desc" : "asc" };
                        if (current.direction === (column.numeric ? "desc" : "asc")) return { ...current, direction: column.numeric ? "asc" : "desc" };
                        return null;
                      })}
                      className="inline-flex items-center gap-1 rounded-md text-start text-xs font-semibold text-muted-foreground transition hover:text-foreground"
                    >
                      <span>{column.label}</span><Icon className="size-3.5 shrink-0 opacity-70" aria-hidden />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {topSpace > 0 ? <tr aria-hidden><td colSpan={columns.length} style={{ height: topSpace, padding: 0, border: 0 }} /></tr> : null}
            {visible.map((row) => (
              <tr key={row.id} className="h-11 [&_td]:h-11 [&_td]:overflow-hidden [&_td]:text-ellipsis [&_td]:whitespace-nowrap [&_td]:py-0">
                <td className="numeric">{row.dateLabel}</td>
                <td><span className="numeric">{row.asset}</span></td>
                <td><SideBadge side={row.type} label={row.typeLabel} /></td>
                <td className="numeric">{row.qtyLabel}</td>
                <td className="numeric">{row.priceLabel}</td>
                <td title={row.note}>{row.note}</td>
              </tr>
            ))}
            {bottomSpace > 0 ? <tr aria-hidden><td colSpan={columns.length} style={{ height: bottomSpace, padding: 0, border: 0 }} /></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
