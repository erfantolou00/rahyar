import { formatMoney, formatNumber, formatTimestamp } from "@/lib/finance/format";
import { reportTypeLabels } from "@/lib/finance/labels";
import { parseFisContent } from "@/lib/finance/publish-fis";
import type { Report } from "@/lib/finance/types";
import { formatWeekChange, parseWeeklyContent } from "@/lib/finance/weekly";

export type SavedReportItem = {
  id: string;
  href: string;
  typeLabel: string;
  createdAt: string;
  dateTime: string;
  summary: string;
};

export function summarizeReport(report: Report): SavedReportItem {
  const weekly = parseWeeklyContent(report.content);
  const fis = parseFisContent(report.content);
  const summary = weekly
    ? `ارزش ${formatMoney(weekly.portfolio.total_value)} · ${formatWeekChange(weekly.portfolio.change_value, weekly.portfolio.change_percent)} · ${formatNumber(weekly.alerts.length, 0)} هشدار`
    : fis
      ? `ارزیابی ${formatNumber(fis.stocks.length, 0)} سهم`
      : "تصویر ذخیره‌شدهٔ دفتر";
  return {
    id: report.id,
    href: `/reports/${report.id}`,
    typeLabel: reportTypeLabels[report.type],
    createdAt: formatTimestamp(report.created_at),
    dateTime: report.created_at,
    summary,
  };
}
