"use client";

import { useMemo, useState } from "react";
import KpiCard from "../../components/KpiCard";
import { IconAlert, IconCard, IconCheck, IconFilter, IconWallet } from "../../components/Icons";
import PaymentTable from "../../components/PaymentTable";
import { usePayments } from "../../hooks/usePayments";
import type { PaymentStatus } from "../../lib/types";

/** Payment list — polls GET /payments every 3 s, with a manual refresh. */
export default function PaymentsPage() {
  const [status, setStatus] = useState<string | undefined>(undefined);
  const { payments, total, loading, error, refresh } = usePayments(50, status);

  const [filterOpen, setFilterOpen] = useState(false);

  // KPI stats derived from the loaded payments. Delta = newer half vs older half.
  const kpis = useMemo(() => {
    const sorted = [...payments].sort((x, y) => x.created_at.localeCompare(y.created_at));
    const mid = Math.floor(sorted.length / 2);
    const older = sorted.slice(0, mid);
    const newer = sorted.slice(mid);
    const count = (rows: typeof payments, f: (p: (typeof payments)[number]) => boolean) =>
      rows.filter(f).length;
    const delta = (o: number, n: number) => {
      if (o === 0) return { pct: n === 0 ? "0.0%" : "new", up: n > 0 };
      const d = ((n - o) / o) * 100;
      return { pct: `${Math.abs(d).toFixed(1)}%`, up: d >= 0 };
    };
    const ok = (p: (typeof payments)[number]) => p.status === "CAPTURED" || p.status === "AUTHORIZED";
    const bad = (p: (typeof payments)[number]) => p.status === "FAILED";
    const avg = (rows: typeof payments) =>
      rows.length ? rows.reduce((t, p) => t + p.amount, 0) / rows.length : 0;
    return {
      total: { v: total, ...delta(older.length, newer.length) },
      ok: { v: count(payments, ok), ...delta(count(older, ok), count(newer, ok)) },
      bad: { v: count(payments, bad), ...delta(count(older, bad), count(newer, bad)) },
      avg: { v: avg(payments), ...delta(avg(older), avg(newer)) },
    };
  }, [payments, total]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Payments</h1>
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
            <div className="absolute right-0 top-full z-10 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
              {[undefined, "PENDING", "AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"].map((s) => (
                <button
                  key={s ?? "all"}
                  onClick={() => {
                    setStatus(s as PaymentStatus | undefined);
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
        <KpiCard label="Total Payments" value={kpis.total.v.toLocaleString("en-GB")}
          delta={kpis.total.pct} trend={kpis.total.up ? "up" : "down"} good={kpis.total.up} icon={<IconCard />} />
        <KpiCard label="Succeeded" value={kpis.ok.v.toLocaleString("en-GB")}
          delta={kpis.ok.pct} trend={kpis.ok.up ? "up" : "down"} good={kpis.ok.up} icon={<IconCheck />} />
        <KpiCard label="Failed (503)" value={kpis.bad.v.toLocaleString("en-GB")}
          delta={kpis.bad.pct} trend={kpis.bad.up ? "up" : "down"} good={!kpis.bad.up} icon={<IconAlert />} />
        <KpiCard label="Avg Amount" value={`৳${Math.round(kpis.avg.v).toLocaleString("en-GB")}`}
          delta={kpis.avg.pct} trend={kpis.avg.up ? "up" : "down"} good={kpis.avg.up} icon={<IconWallet />} />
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
        {loading && payments.length === 0 ? (
          <p className="py-8 text-center text-slate-500">Loading payments…</p>
        ) : (
          <PaymentTable payments={payments} />
        )}
      </div>
    </div>
  );
}
