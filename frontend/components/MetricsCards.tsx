import type { Incident } from "../lib/types";
import { IconActivity, IconAlert, IconBolt, IconCheck } from "./Icons";
import KpiCard from "./KpiCard";

/** The 4 KPI cards on the dashboard, derived from GET /incidents. */
export default function MetricsCards({ incidents }: { incidents: Incident[] }) {
  const active = incidents.filter((i) => i.status !== "RESOLVED").length;
  const review = incidents.filter((i) => i.status === "NEEDS_REVIEW" || i.status === "ESCALATED").length;
  const worst = incidents.reduce((m, i) => Math.max(m, i.indicator?.burn_rate ?? 0), 0);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard label="Total incidents" value={incidents.length.toLocaleString("en-GB")} hint="all time" icon={<IconActivity />} />
      <KpiCard
        label="Active"
        value={String(active)}
        good={active === 0}
        hint={`${incidents.length - active} resolved`}
        icon={<IconCheck />}
      />
      <KpiCard
        label="Needs review / Escalated"
        value={String(review)}
        good={review === 0}
        hint="needs a human"
        icon={<IconAlert />}
      />
      <KpiCard label="Worst burn" value={`${worst.toFixed(1)}x`} good={worst < 10} hint="max burn rate" icon={<IconBolt />} />
    </div>
  );
}
