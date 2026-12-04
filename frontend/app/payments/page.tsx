"use client";

import { useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { IconActivity, IconAlert, IconBolt, IconCheck, IconFilter } from "../../components/Icons";
import PaymentTable from "../../components/PaymentTable";
import { useIncidents } from "../../hooks/useIncidents";

const STATUSES = [
  undefined,
  "DETECTED",
  "ATTRIBUTING",
  "ATTRIBUTED",
  "PLANNING",
  "AWAITING_APPROVAL",
  "EXECUTING",
  "VERIFYING",
  "RESOLVED",
  "NEEDS_REVIEW",
  "ESCALATED",
];

/** Incident list — polls GET /incidents every 5 s, with a manual refresh. */
export default function IncidentsPage() {
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [filterOpen, setFilterOpen] = useState(false);
  const { incidents, loading, error, refresh } = useIncidents();

  const shown = useMemo(
    () => (status ? incidents.filter((i) => i.status === status) : incidents),
    [incidents, status],
  );

  const kpis = useMemo(() => {
    const active = incidents.filter((i) => i.status !== "RESOLVED").length;
    const review = incidents.filter((i) => i.status === "NEEDS_REVIEW" || i.status === "ESCALATED").length;
    const worst = incidents.reduce((m, i) => Math.max(m, i.indicator?.burn_rate ?? 0), 0);
    return { total: incidents.length, active, review, worst };
  }, [incidents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Incidents</h1>
        <div className="relative flex items-center gap-2">
          <button
            onClick={refresh}
            className="rounded-full px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            aria-expanded={filterOpen}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <IconFilter width={16} height={16} />
            Filter{status ? `: ${status}` : ""}
          </button>
          {filterOpen && (
            <div className="absolute right-0 top-full z-10 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
              {STATUSES.map((s) => (
                <button
                  key={s ?? "all"}
                  onClick={() => {
                    setStatus(s);
                    setFilterOpen(false);
                  }}
                  className={`block w-full rounded-lg px-3 py-1.5 text-left text-sm ${
                    status === s ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s ?? "All statuses"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Total Incidents" value={kpis.total.toLocaleString("en-GB")} icon={<IconActivity />} />
        <KpiCard label="Active" value={String(kpis.active)} good={kpis.active === 0} icon={<IconCheck />} />
        <KpiCard label="Needs review / Escalated" value={String(kpis.review)} good={kpis.review === 0} icon={<IconAlert />} />
        <KpiCard label="Worst burn" value={`${kpis.worst.toFixed(1)}x`} good={kpis.worst < 10} icon={<IconBolt />} />
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Backend unreachable</p>
          <p className="mt-1 text-sm text-red-700">{error.message}</p>
          <button
            onClick={refresh}
            className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      <div>
        {loading && incidents.length === 0 ? (
          <p className="py-8 text-center text-slate-500">Loading incidents…</p>
        ) : (
          <PaymentTable incidents={shown} />
        )}
      </div>
    </div>
  );
}
