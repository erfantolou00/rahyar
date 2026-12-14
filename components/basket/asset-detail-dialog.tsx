"use client";

import { useEffect, useState } from "react";
import { HoldingMove } from "@/components/basket/holding-move";
import { ChartContainer, InteractiveLineChart } from "@/components/dashboard/chart-container";
import { basketColumns } from "@/lib/finance/basket-fields";
import { chartCacheKey, loadCachedChart, peekReadyChart } from "@/lib/finance/chart-cache";
import { isLedgerAsset } from "@/lib/finance/holding-move";
import type { NightlyChart } from "@/lib/finance/holding-chart";
import type { PresentedRow } from "@/lib/finance/basket-view";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export type HoldingChart = NightlyChart;

async function fetchNightlyChart(id: string): Promise<HoldingChart> {
  const response = await fetch(`/api/holdings/${id}/chart`);
  if (!response.ok) throw new Error("chart");
  const body = (await response.json()) as HoldingChart;
  if ((body.basis !== "price" && body.basis !== "value") || !Array.isArray(body.points)) {
    throw new Error("chart");
  }
  return body;
}

function NightChart({ row }: { row: PresentedRow }) {
  const key = chartCacheKey(row.id, `${row.cells.currentValue}|${row.values.quantity}|${row.values.avg_buy_price}`);
  const cached = peekReadyChart<HoldingChart>(key);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<
    { key: string; status: "loading" } | { key: string; status: "ready"; chart: HoldingChart } | { key: string; status: "error" }
  >(cached ? { key, status: "ready", chart: cached } : { key, status: "loading" });

  if (state.key !== key) {
    const hit = peekReadyChart<HoldingChart>(key);
    setState(hit ? { key, status: "ready", chart: hit } : { key, status: "loading" });
  }

  useEffect(() => {
    if (peekReadyChart<HoldingChart>(key)) return;
    let ignore = false;
    void loadCachedChart(key, () => fetchNightlyChart(row.id))
      .then((chart) => {
        if (!ignore) setState({ key, status: "ready", chart });
      })
      .catch(() => {
        if (!ignore) setState({ key, status: "error" });
      });
    return () => {
      ignore = true;
    };
  }, [key, attempt, row.id]);

  if (state.key !== key || state.status === "loading") {
    return (
      <p className="text-sm leading-7 text-muted-foreground" aria-busy="true">
        در حال خواندن روند شبانه...
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <div className="grid gap-2">
        <p className="text-sm leading-7 text-muted-foreground">روند شبانه خوانده نشد.</p>
        <div>
          <Button type="button" size="sm" variant="outline" onClick={() => setAttempt((current) => current + 1)}>
            تلاش دوباره
          </Button>
        </div>
      </div>
    );
  }

  const chart = state.chart;
  const basis = chart.basis === "price" ? "قیمت" : "ارزش";
  return (
    <ChartContainer
      title={`روند ${basis} شبانه`}
      description={
        chart.note ??
        (chart.basis === "price"
          ? "قیمت پایانی هر شب، با همان مبنای کارت دارایی."
          : "وقتی قیمت واحد ثبت نشده باشد، ارزش ریالی شبانه رسم می‌شود.")
      }
      density="compact"
    >
      <InteractiveLineChart points={chart.points} unit={chart.basis === "value" ? "ریال" : undefined} />
    </ChartContainer>
  );
}

export function AssetDetailDialog({
  row,
  onClose,
  onEdit,
  onRemove,
  onGrowth,
}: {
  row: PresentedRow | null;
  onClose: () => void;
  onEdit: (row: PresentedRow) => void;
  onRemove: (row: PresentedRow) => void;
  onGrowth: (row: PresentedRow) => void;
}) {
  return (
    <Dialog open={row != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        {row ? (
          <>
            <DialogHeader>
              <DialogTitle>{row.cells.name}</DialogTitle>
              <DialogDescription>
                {row.cells.type}
                {row.updatedLabel ? ` · ${row.updatedLabel}` : ""}
              </DialogDescription>
            </DialogHeader>
            <NightChart row={row} />
            <dl className="grid gap-2">
              {basketColumns.map((column) => (
                <div key={column.key} className="flex items-start justify-between gap-3 text-sm">
                  <dt className="text-muted-foreground">{column.label}</dt>
                  <dd className={column.numeric ? "numeric text-end" : "text-end"}>{row.cells[column.key]}</dd>
                </div>
              ))}
            </dl>
            {isLedgerAsset(row.values.type) ? <HoldingMove row={row} /> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => onEdit(row)}>
                ویرایش
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => onGrowth(row)}>
                رشد از معاملات
              </Button>
              <Button type="button" size="sm" variant="destructive" onClick={() => onRemove(row)}>
                حذف
              </Button>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
