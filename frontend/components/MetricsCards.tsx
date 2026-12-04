import type { MetricsResponse } from "../lib/types";

function Card({
  label,
  value,
  sub,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  tone: "default" | "good" | "bad";
}) {
  const toneClass =
    tone === "good"
      ? "text-emerald-700"
      : tone === "bad"
        ? "text-red-600"
        : "text-gray-900";
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-gray-500">
        {label}
      </div>
      <div className={`mt-1 text-3xl font-bold ${toneClass}`}>{value}</div>
      <div className="mt-1 text-xs text-gray-500">{sub}</div>
    </div>
  );
}

/** The 4 big numbers on the dashboard, from GET /metrics.json. */
export default function MetricsCards({ metrics }: { metrics: MetricsResponse }) {
  const errorPct = (metrics.error_rate * 100).toFixed(1);
  const successPct = ((1 - metrics.error_rate) * 100).toFixed(1);
  const errorTone = metrics.error_rate >= 0.05 ? "bad" : "good";
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card
        label="Total requests"
        value={metrics.total_requests.toLocaleString("en-GB")}
        sub={`window: last ${metrics.window_seconds}s`}
        tone="default"
      />
      <Card
        label="Success"
        value={`${successPct}%`}
        sub={`${metrics.success.toLocaleString("en-GB")} succeeded`}
        tone="good"
      />
      <Card
        label="Error (503)"
        value={`${errorPct}%`}
        sub={`${metrics.errors.toLocaleString("en-GB")} failed`}
        tone={errorTone}
      />
      <Card
        label="Avg latency"
        value={`${metrics.avg_latency_ms} ms`}
        sub="per request"
        tone="default"
      />
    </div>
  );
}
