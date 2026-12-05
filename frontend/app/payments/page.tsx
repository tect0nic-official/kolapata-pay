"use client";

import { useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { IconActivity, IconAlert, IconBolt, IconCheck, IconFilter } from "../../components/Icons";
import PaymentTable from "../../components/PaymentTable";
import { useIncidents } from "../../hooks/useIncidents";

type TabKey = "all" | "active" | "review" | "resolved";
const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "review", label: "Needs review" },
  { key: "resolved", label: "Resolved" },
];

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
  const [tab, setTab] = useState<TabKey>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const { incidents, loading, error, refresh } = useIncidents();

  const inTab = (i: { status: string }, t: TabKey) =>
    t === "all"
      ? true
      : t === "active"
        ? i.status !== "RESOLVED"
        : t === "review"
          ? i.status === "NEEDS_REVIEW" || i.status === "ESCALATED"
          : i.status === "RESOLVED";

  const shown = useMemo(
    () => incidents.filter((i) => inTab(i, tab) && (!status || i.status === status)),
    [incidents, status, tab],
  );
  const tabCount = (t: TabKey) => incidents.filter((i) => inTab(i, t)).length;

  const kpis = useMemo(() => {
    const active = incidents.filter((i) => i.status !== "RESOLVED").length;
    const review = incidents.filter((i) => i.status === "NEEDS_REVIEW" || i.status === "ESCALATED").length;
    const worst = incidents.reduce((m, i) => Math.max(m, i.indicator?.burn_rate ?? 0), 0);
    return { total: incidents.length, active, review, worst };
  }, [incidents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Incidents</h1>
          <p className="mt-1 text-sm text-slate-500">You have {kpis.total} incidents today</p>
        </div>
        <div className="relative flex items-center gap-2">
          <button
            onClick={refresh}
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-900"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            aria-expanded={filterOpen}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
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
                    status === s ? "bg-orange-50 text-orange-700" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {s ?? "All statuses"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Incident status" className="flex gap-6 overflow-x-auto border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 pb-2.5 text-sm font-medium transition-colors ${
              tab === t.key
                ? "border-orange-500 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
            <span className="rounded-full bg-slate-100 px-1.5 py-px text-[11px] font-semibold text-slate-500">
              {tabCount(t.key)}
            </span>
          </button>
        ))}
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
