"use client";

import type { ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/dashboard/card";
import { formatNumber } from "@/lib/finance/format";
import { colorVar } from "@/lib/theme";

export function ChartContainer({
  title,
  description,
  action,
  children,
  className,
  density = "regular",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  density?: "regular" | "compact";
}) {
  return (
    <Card title={title} description={description} action={action} className={className} density={density}>
      {children}
    </Card>
  );
}

export function InteractiveLineChart({
  points,
  unit,
}: {
  points: { label: string; value: number }[];
  unit?: string;
}) {
  if (points.length < 2) {
    return (
      <div className="grid h-40 place-items-center rounded-xl border border-dashed border-line px-4 text-center text-sm leading-7 text-muted-foreground">
        از شب دوم این خط رسم می‌شود.
      </div>
    );
  }

  const first = points[0]?.value ?? 0;
  const last = points[points.length - 1]?.value ?? 0;
  const stroke = last >= first ? colorVar.profit : colorVar.loss;
  const maxAmount = Math.max(...points.map((point) => Math.abs(point.value)));
  const divisor = maxAmount >= 1_000_000_000 ? 1_000_000_000 : maxAmount >= 1_000_000 ? 1_000_000 : 1;
  const axisUnit = divisor === 1_000_000_000 ? "میلیارد ریال" : divisor === 1_000_000 ? "میلیون ریال" : "ریال";

  return (
    <div dir="ltr">
      <div className="mb-1 flex justify-end text-[11px] text-muted-foreground" dir="rtl">
        مبلغ · {axisUnit}
      </div>
      <div className="h-48 w-full sm:h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 8, right: 10, left: 2, bottom: 4 }}>
            <defs>
              <linearGradient id="portfolio-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
                <stop offset="95%" stopColor={stroke} stopOpacity={0.015} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={colorVar.line} strokeDasharray="3 5" />
            <XAxis
              dataKey="label"
              interval="preserveStartEnd"
              minTickGap={20}
              tick={{ fontSize: 10, fill: colorVar.muted }}
              tickLine={false}
              axisLine={{ stroke: colorVar.line }}
              tickMargin={9}
            />
            <YAxis
              domain={["auto", "auto"]}
              tickCount={5}
              width={divisor === 1 ? 70 : 48}
              tickFormatter={(value: number) => formatNumber(value / divisor, divisor === 1 ? 0 : 1)}
              tick={{ fontSize: 10, fill: colorVar.muted }}
              tickLine={false}
              axisLine={false}
              mirror={false}
            />
            <Tooltip
              content={(props) => {
                const raw = props.payload?.[0]?.value;
                const amount = typeof raw === "number" ? raw : null;
                if (!props.active || amount == null) return null;
                return (
                  <div className="rounded-lg border border-line bg-popover px-2 py-1 text-xs text-popover-foreground">
                    <p>{props.label}</p>
                    <p className="numeric mt-1">
                      {formatNumber(amount, 0)}
                      {unit ? ` ${unit}` : ""}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={stroke}
              strokeWidth={2.5}
              fill="url(#portfolio-area)"
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p dir="rtl" className="mt-1 text-center text-[11px] text-muted-foreground">تاریخ</p>
    </div>
  );
}
