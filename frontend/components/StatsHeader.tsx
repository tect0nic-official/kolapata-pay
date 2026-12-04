import type { Incident } from "../lib/types";

/** Compact live-stats band: counts + sparkline of recent raw_error_rate (plain SVG). */
export default function StatsHeader({ incidents }: { incidents: Incident[] }) {
  const total = incidents.length;
  const active = incidents.filter((i) => i.status !== "RESOLVED").length;
  const review = incidents.filter((i) => i.status === "NEEDS_REVIEW" || i.status === "ESCALATED").length;

  // incidents come newest-first; plot oldest -> newest, last 30.
  const series = [...incidents].reverse().slice(-30).map((i) => Math.min(1, Math.max(0, i.indicator?.raw_error_rate ?? 0)));
  const W = 240;
  const H = 40;
  const pts = series.map((v, i) => {
    const x = series.length === 1 ? W / 2 : (i / (series.length - 1)) * W;
    const y = H - 2 - v * (H - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = series[series.length - 1];

  const stat = (label: string, value: number, tone: string) => (
    <div>
      <div className={`text-2xl font-semibold leading-none ${tone}`}>{value}</div>
      <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</div>
    </div>
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-6 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div className="flex items-center gap-8">
        {stat("Total", total, "text-slate-900")}
        {stat("Active", active, "text-indigo-600")}
        {stat("Needs review / escalated", review, review > 0 ? "text-red-600" : "text-slate-900")}
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Raw error rate</div>
          <div className="text-sm font-semibold text-slate-800">
            {last === undefined ? "—" : `${(last * 100).toFixed(1)}%`}
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Error rate of last incidents" className="max-w-full">
          <line x1="0" y1={H - 1} x2={W} y2={H - 1} stroke="#e2e8f0" />
          {pts.length > 1 && (
            <polyline points={pts.join(" ")} fill="none" stroke="#4f46e5" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          )}
          {pts.length > 0 && (
            <circle cx={pts[pts.length - 1].split(",")[0]} cy={pts[pts.length - 1].split(",")[1]} r="3" fill="#4f46e5" />
          )}
        </svg>
      </div>
    </div>
  );
}
