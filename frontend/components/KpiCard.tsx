import type { ReactNode } from "react";

export type Trend = "up" | "down";

/** Reference-style KPI card: label, big number, coloured delta, icon top-right.
 *  `good` decides the colour (green/red); `trend` decides the triangle direction. */
export default function KpiCard({
  label,
  value,
  delta,
  trend,
  good,
  hint,
  icon,
}: {
  label: string;
  value: string;
  delta?: string;
  trend?: Trend;
  good?: boolean;
  hint?: string;
  icon: ReactNode;
}) {
  const color = good === false ? "text-red-600" : "text-emerald-600";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <span className="text-slate-400">{icon}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-slate-900">{value}</span>
        {delta && trend && (
          <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${color}`}>
            <span aria-hidden className="text-[9px] leading-none">
              {trend === "up" ? "▲" : "▼"}
            </span>
            {delta}
          </span>
        )}
      </div>
      {hint && <div className="mt-1 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}
