"use client";

import DemoPanel from "../../components/DemoPanel";
import ScenarioPanel from "../../components/ScenarioPanel";
import PaymentJourney from "../../components/PaymentJourney";
import ErrorChart from "../../components/ErrorChart";
import StatsHeader from "../../components/StatsHeader";
import MetricsCards from "../../components/MetricsCards";
import { useHealth } from "../../hooks/useHealth";
import { useIncidents } from "../../hooks/useIncidents";

/** Live dashboard — the heart of the demo.
 *  Incidents poll every 5 s from GET /incidents; health dots come from
 *  the GET /health checks map. Demo panel below. */
export default function DashboardPage() {
  const { incidents, loading, error, refresh: refreshIncidents } = useIncidents();
  const { health, refresh: refreshHealth } = useHealth();
  const refresh = () => {
    refreshIncidents();
    refreshHealth();
  };

  // Oldest -> newest, last 30 incidents: raw error rate as the chart series.
  const points = [...incidents]
    .reverse()
    .slice(-30)
    .map((i) => {
      const err = Math.min(100, Math.max(0, (i.indicator?.raw_error_rate ?? 0) * 100));
      return {
        t: new Date(i.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }),
        successPct: Number((100 - err).toFixed(1)),
        errorPct: Number(err.toFixed(1)),
      };
    });

  const services: Array<[string, string]> = health
    ? Object.entries(health.checks).map(([k, v]) => [k, v.status])
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Live dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Incident commander · updates every 5 seconds
            {health && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  health.status === "ok"
                    ? "bg-emerald-100 text-emerald-800"
                    : health.status === "degraded"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-red-100 text-red-800"
                }`}
              >
                {health.status === "ok" ? "SERVICES HEALTHY" : health.status.toUpperCase()}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={refresh}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Refresh now
        </button>
      </div>

      {error && incidents.length === 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <p className="font-semibold text-red-800">Backend unreachable</p>
          <p className="mt-1 text-sm text-red-700">{error.message}</p>
          <p className="mt-1 text-sm text-red-700">
            Check the health dots below — if the backend is down, nothing here
            can load. The page itself stays up.
          </p>
          <button
            onClick={refresh}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {loading && incidents.length === 0 && !error ? (
        <p className="py-8 text-center text-slate-500">Loading incidents…</p>
      ) : (
        !(error && incidents.length === 0) && (
          <>
            <StatsHeader incidents={incidents} />
            <MetricsCards incidents={incidents} />
            <ErrorChart points={points} />
          </>
        )
      )}

      {/* Service health — three separate dots from the services map */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/0.04)]">
        <h2 className="text-sm font-semibold text-slate-900">Service health</h2>
        <div className="mt-3 flex flex-wrap gap-6">
          {services.length === 0 ? (
            <p className="text-sm text-slate-400">Waiting for /health…</p>
          ) : (
            services.map(([name, status]) => (
              <span key={name} className="flex items-center gap-2 text-sm">
                <span
                  className={`inline-block h-3 w-3 rounded-full ${
                    status === "up"
                      ? "bg-emerald-500"
                      : status === "down"
                        ? "bg-red-500"
                        : "bg-slate-400"
                  }`}
                />
                <span className="font-mono text-xs">{name}</span>
                <span className="text-slate-500">{status}</span>
              </span>
            ))
          )}
        </div>
      </div>

      {/* Payment journey — normal → error → AI fix, live from incidents */}
      <PaymentJourney incidents={incidents} onAction={refresh} />

      <DemoPanel onSent={refresh} />
      <ScenarioPanel />
    </div>
  );
}
