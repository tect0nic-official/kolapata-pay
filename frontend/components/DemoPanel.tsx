"use client";

import { useState } from "react";
import { ApiError, incidentUrl, sendToAi } from "../lib/api";
import type { SendToAiResult } from "../lib/types";

/** Demo control panel — "Send to AI" builds the Kolapata fixture client-side
 *  and runs it through the commander (POST /scenarios/Kolapata/run). */
export default function DemoPanel({ onSent }: { onSent?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SendToAiResult | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await sendToAi();
      setResult(r);
      onSent?.();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Demo control panel</h2>
      <p className="mt-1 text-xs text-slate-500">
        Sends a synthetic Kolapata incident (~60% errors, pool 200 → 20) to the AI commander.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={send}
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Sending…" : "Send to AI"}
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {result && (
        <p className="mt-3 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-700">
          Incident {result.id} created ({result.severity}, {result.status}){" "}
          <a
            href={incidentUrl(result.id)}
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline"
          >
            View in commander
          </a>
        </p>
      )}
    </div>
  );
}
