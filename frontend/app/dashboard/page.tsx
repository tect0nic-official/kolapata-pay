"use client";

import DemoPanel from "../../components/DemoPanel";
import ErrorChart from "../../components/ErrorChart";
import LoadGenerator from "../../components/LoadGenerator";
import MetricsCards from "../../components/MetricsCards";
import { useMetrics } from "../../hooks/useMetrics";

/** Live dashboard — the heart of the demo.
 *  Metrics poll every 2 s from GET /metrics.json; health dots come from
 *  the GET /health services map. Demo panel + load generator below. */
export default function DashboardPage() {
  const { metrics, health, points, loading, error, refresh } = useMetrics();

  const services: Array<[string, string]> = health
    ? Object.entries(health.services)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Live dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Gateway-edge SLI · updates every 2 seconds
            {health && (
              <span
                className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  health.status === "ok"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {health.status === "ok" ? "ALL HEALTHY" : "DEGRADED"}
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

      {error && !metrics && (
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

      {loading && !metrics ? (
        <p className="py-8 text-center text-slate-500">Loading live metrics…</p>
      ) : (
        metrics && (
          <>
            <MetricsCards metrics={metrics} />
            <ErrorChart points={points} />
          </>
        )
      )}

      {/* Service health — three separate dots from the services map */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Service health</h2>
        <div className="mt-3 flex flex-wrap gap-6">
          {services.length === 0 ? (
            <p className="text-sm text-slate-400">Waiting for /health…</p>
          ) : (
            services.map(([name, status]) => (
              <span key={name} className="flex items-center gap-2 text-sm">
                <span
                  className={`inline-block h-3 w-3 rounded-full ${
                    status === "ok"
                      ? "bg-emerald-500"
                      : status === "degraded"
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

      <div className="grid gap-6 md:grid-cols-2">
        <DemoPanel />
        <LoadGenerator />
      </div>
    </div>
  );
}
