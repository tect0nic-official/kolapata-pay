"use client";

import { useState } from "react";
import { ApiError, incidentUrl, issueSearchUrl, triggerScenario, type ScenarioKind } from "../lib/api";
import Toast, { type ToastData } from "./Toast";

/** Incident scenario panel — fires a payment incident the AI commander will handle. */
export default function ScenarioPanel() {
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);

  async function run(kind: ScenarioKind) {
    setBusy(true);
    setToast(null);
    try {
      const r = await triggerScenario(kind);
      setToast({
        kind: "success",
        id: r.id,
        severity: r.severity,
        status: r.status,
        incidentHref: incidentUrl(r.id),
        issueHref: issueSearchUrl(r.id),
      });
    } catch (e) {
      setToast({ kind: "error", message: e instanceof ApiError ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Trigger a scenario</h2>
      <p className="mt-1 text-xs text-slate-500">
        Fire a payment incident the AI commander will handle.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => run("pool_exhaustion")}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
        >
          Pool 200 → 20
        </button>
        <button
          onClick={() => run("recover")}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Recover 20 → 200
        </button>
        <button
          onClick={() => run("latency_spike")}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Latency spike
        </button>
        <button
          onClick={() => run("canary_bad_deploy")}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Canary bad deploy
        </button>
        <button
          onClick={() => run("partial_outage")}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Partial outage
        </button>
      </div>

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
