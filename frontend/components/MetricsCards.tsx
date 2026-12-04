import type { MetricsResponse } from "../lib/types";
import { IconActivity, IconAlert, IconBolt, IconCheck } from "./Icons";
import KpiCard from "./KpiCard";

/** The 4 KPI cards on the dashboard, from GET /metrics.json. */
export default function MetricsCards({ metrics }: { metrics: MetricsResponse }) {
  const errorPct = (metrics.error_rate * 100).toFixed(1);
  const successPct = ((1 - metrics.error_rate) * 100).toFixed(1);
  const errorBad = metrics.error_rate >= 0.05;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Total requests"
        value={metrics.total_requests.toLocaleString("en-GB")}
        hint={`window: last ${metrics.window_seconds}s`}
        icon={<IconActivity />}
      />
      <KpiCard
        label="Success"
        value={`${successPct}%`}
        delta={`${successPct}%`}
        trend="up"
        good
        hint={`${metrics.success.toLocaleString("en-GB")} succeeded`}
        icon={<IconCheck />}
      />
      <KpiCard
        label="Error (503)"
        value={`${errorPct}%`}
        delta={`${errorPct}%`}
        trend={errorBad ? "up" : "down"}
        good={!errorBad}
        hint={`${metrics.errors.toLocaleString("en-GB")} failed`}
        icon={<IconAlert />}
      />
      <KpiCard
        label="Avg latency"
        value={`${metrics.avg_latency_ms} ms`}
        hint="per request"
        icon={<IconBolt />}
      />
    </div>
  );
}
