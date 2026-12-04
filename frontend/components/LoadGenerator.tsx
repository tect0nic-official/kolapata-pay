"use client";

import { useState } from "react";
import { ApiError, triggerLoad } from "../lib/api";
import type { LoadResponse } from "../lib/types";

/**
 * Load generator — the UI only TRIGGERS the burst via POST /admin/load.
 * It never loops POST /payments itself: the browser opens only ~6
 * concurrent connections per host, so a browser burst would be fake.
 * Progress / results come from the dashboard metrics + payment list.
 */
export default function LoadGenerator() {
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<LoadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(requests: number) {
    setBusy(true);
    setError(null);
    setLast(null);
    try {
      const res = await triggerLoad(requests, 50);
      setLast(res);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Load generator</h2>
      <p className="mt-1 text-xs text-slate-500">
        The button only triggers the burst — the backend sends the requests
        (50 concurrent workers). Watch the spike on the chart above.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => send(50)}
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send 50 payments
        </button>
        <button
          onClick={() => send(200)}
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send 200 payments
        </button>
      </div>

      {busy && (
        <p className="mt-3 text-sm text-slate-600">Burst running… watch the chart.</p>
      )}
      {last && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
          Sent {last.sent} — success {last.success}, failed{" "}
          <span className={last.failed > 0 ? "font-semibold text-red-600" : ""}>
            {last.failed}
          </span>
        </p>
      )}
      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}
