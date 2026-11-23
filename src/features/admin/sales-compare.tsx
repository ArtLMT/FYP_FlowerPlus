import { getSalesReport, type SalesReport } from "@/lib/services/finance";
import { addDays } from "@/lib/utils";

/**
 * A figure means more beside the same figure for the period before it (decision record 2026-11-22),
 * so Doanh thu and Tổng quan read the chosen range and the same number of days just before it.
 */

export const daysInRange = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000) + 1;

/** The current range, and the one before it; the comparison is left out if only that read fails. */
export async function loadWithPrevious(from: string, to: string): Promise<{ current: SalesReport; previous: SalesReport | null }> {
  const days = daysInRange(from, to);
  const [current, previous] = await Promise.all([
    getSalesReport(from, to),
    getSalesReport(addDays(from, -days), addDays(from, -1)).catch(() => null),
  ]);
  return { current, previous };
}

/**
 * "▲ 12% so với 7 ngày trước". `upIsGood` colours the change (revenue and profit up is good);
 * leave it out for figures where up is neither good nor bad, such as material cost.
 */
export function ChangeNote({ now, before, days, upIsGood }: { now: number; before: number | undefined; days: number; upIsGood?: boolean }) {
  if (before === undefined) return null;
  const period = `${days} ngày trước`;
  if (before === 0) {
    return <span className="text-xs text-text-secondary">{now === 0 ? `Bằng ${period}` : `${period}: 0đ`}</span>;
  }
  const change = ((now - before) / Math.abs(before)) * 100;
  const rounded = Math.round(Math.abs(change));
  if (rounded === 0) return <span className="text-xs text-text-secondary">Bằng {period}</span>;
  const up = change > 0;
  const tone = upIsGood === undefined ? "text-text-secondary" : up === upIsGood ? "text-emerald-800" : "text-red-800";
  return <span className={`text-xs font-semibold ${tone}`}>
    <span aria-hidden="true">{up ? "▲" : "▼"} </span>
    <span className="sr-only">{up ? "Tăng" : "Giảm"} </span>
    {rounded.toLocaleString("vi-VN")}% <span className="font-normal text-text-secondary">so với {period}</span>
  </span>;
}
