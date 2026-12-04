import type { MetricsResponse } from "../lib/types";
import { IconActivity, IconAlert, IconBolt, IconCheck } from "./Icons";

function Card({
  label,
  value,
  sub,
  chip,
  tone,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  chip?: string;
  tone: "default" | "good" | "bad";
  icon: React.ReactNode;
}) {
  const chipClass =
    tone === "good"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "bad"
        ? "bg-red-50 text-red-700"
        : "bg-slate-100 text-slate-600";
  const iconClass =
    tone === "good"
      ? "bg-emerald-50 text-emerald-600"
      : tone === "bad"
        ? "bg-red-50 text-red-600"
        : "bg-indigo-50 text-indigo-600";
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="text-sm font-medium text-slate-500">{label}</div>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}>
          {icon}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-3xl font-semibold tracking-tight text-slate-900">{value}</span>
        {chip && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${chipClass}`}>
            {chip}
          </span>
        )}
      </div>
      <div className="mt-1 text-xs text-slate-400">{sub}</div>
    </div>
  );
}

/** The 4 KPI cards on the dashboard, from GET /metrics.json. */
export default function MetricsCards({ metrics }: { metrics: MetricsResponse }) {
  const errorPct = (metrics.error_rate * 100).toFixed(1);
  const successPct = ((1 - metrics.error_rate) * 100).toFixed(1);
  const errorTone = metrics.error_rate >= 0.05 ? "bad" : "good";
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card
        label="Total requests"
        value={metrics.total_requests.toLocaleString("en-GB")}
        sub={`window: last ${metrics.window_seconds}s`}
        tone="default"
        icon={<IconActivity />}
      />
      <Card
        label="Success"
        value={`${successPct}%`}
        chip={`+${successPct}%`}
        sub={`${metrics.success.toLocaleString("en-GB")} succeeded`}
        tone="good"
        icon={<IconCheck />}
      />
      <Card
        label="Error (503)"
        value={`${errorPct}%`}
        chip={`${errorTone === "bad" ? "+" : "-"}${errorPct}%`}
        sub={`${metrics.errors.toLocaleString("en-GB")} failed`}
        tone={errorTone}
        icon={<IconAlert />}
      />
      <Card
        label="Avg latency"
        value={`${metrics.avg_latency_ms} ms`}
        sub="per request"
        tone="default"
        icon={<IconBolt />}
      />
    </div>
  );
}
