"use client";

import type { OverviewSliceView } from "@/lib/overview/view";
import { Pie, PieChart, Cell, ResponsiveContainer, Tooltip } from "recharts";

export function AssetChart({ slices }: { slices: OverviewSliceView[] }) {
  if (slices.length === 0) {
    return <p className="text-sm leading-7 text-muted-foreground">هنوز طبقه‌ای با ارزش ثبت نشده است.</p>;
  }

  const lead = slices[0];

  return (
    <div>
      <div className="relative mx-auto h-56 w-full max-w-[25rem]" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              content={(props) => {
                const slice = props.payload?.[0]?.payload as OverviewSliceView | undefined;
                if (!props.active || !slice) return null;
                return (
                  <div dir="rtl" className="rounded-xl border border-line bg-popover px-3 py-2 text-sm text-popover-foreground shadow-lg">
                    <p className="font-semibold">{slice.label}</p>
                    <p className="numeric mt-1">{slice.weightLabel} · {slice.valueLabel}</p>
                  </div>
                );
              }}
            />
            <Pie
              data={slices}
              dataKey="weight"
              nameKey="label"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              cornerRadius={4}
              stroke="var(--card)"
              strokeWidth={3}
              isAnimationActive={false}
            >
              {slices.map((slice) => <Cell key={slice.id} fill={slice.color} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {lead ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="numeric text-2xl font-bold tracking-tight text-foreground">{lead.weightLabel}</p>
              <p className="mt-1 max-w-24 truncate text-xs text-muted-foreground">{lead.label}</p>
            </div>
          </div>
        ) : null}
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-sm">
          <caption className="sr-only">گزارش ارزش و سهم هر طبقهٔ دارایی</caption>
          <thead>
            <tr className="border-b border-line text-xs text-muted-foreground">
              <th scope="col" className="py-2 text-start font-medium">طبقه</th>
              <th scope="col" className="py-2 text-end font-medium">ارزش فعلی</th>
              <th scope="col" className="py-2 text-end font-medium">سهم از سبد</th>
              <th scope="col" className="py-2 text-end font-medium">وضعیت تخصیص</th>
            </tr>
          </thead>
          <tbody>
            {slices.map((slice) => (
              <tr key={slice.id} className="border-b border-line/70 last:border-0">
                <th scope="row" className="py-3 text-start font-medium">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: slice.color }} />
                    {slice.label}
                  </span>
                </th>
                <td className="numeric py-3 text-end text-muted-foreground">{slice.valueLabel}</td>
                <td className="numeric py-3 text-end font-semibold">{slice.weightLabel}</td>
                <td className={`py-3 text-end text-xs ${slice.statusTone === "ok" ? "text-ok" : slice.status ? "text-warn" : "text-muted-foreground"}`}>
                  {slice.status ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
