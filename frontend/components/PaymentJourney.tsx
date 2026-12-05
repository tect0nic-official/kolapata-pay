"use client";

import { useState } from "react";
import { ApiError, incidentUrl, triggerScenario, type ScenarioKind } from "../lib/api";

/** Minimal shape of an incident used by the journey view. */
export interface JourneyIncident {
  id: string;
  status: string;
  severity?: string;
  created_at: string;
  indicator?: { raw_error_rate?: number } | null;
}

export default function PaymentJourney({
  incidents,
  onAction,
}: {
  incidents: JourneyIncident[];
  onAction?: () => void;
}) {
  const [busy, setBusy] = useState<ScenarioKind | null>(null);
  const [last, setLast] = useState<{ id: string; status: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Same window as the chart: latest 30 incidents (newest first).
  const recent = incidents.slice(0, 30);
  const open = recent.filter((i) => i.status !== "RESOLVED");
  const resolved = recent.filter((i) => i.status === "RESOLVED");
  const worstErr = recent.reduce(
    (m, i) => Math.max(m, (i.indicator?.raw_error_rate ?? 0) * 100),
    0,
  );
  const phase: "normal" | "error" | "fixed" =
    open.length > 0 ? "error" : resolved.length > 0 ? "fixed" : "normal";
  const latestOpen = open[0] ?? null;
  const latestResolved = resolved[0] ?? null;

  async function run(kind: ScenarioKind) {
    setBusy(kind);
    setError(null);
    try {
      const r = await triggerScenario(kind);
      setLast({ id: r.id, status: r.status });
      onAction?.();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  function pill(current: boolean, tone: "green" | "red") {
    const base = "rounded-full px-2 py-0.5 text-xs font-semibold";
    if (!current) return `${base} bg-slate-100 text-slate-500`;
    if (tone === "red") return `${base} bg-red-100 text-red-800`;
    return `${base} bg-emerald-100 text-emerald-800`;
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Payment Journey</h2>
      <p className="mt-1 text-xs text-slate-500">
        Normal → error → AI fix — live, from the latest 30 incidents.
      </p>

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {/* 1 — Normal */}
        <div className="rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">1 · NORMAL</span>
            <span className={pill(phase === "normal", "green")}>
              {phase === "normal" ? "LIVE NOW" : "done"}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">Kolapata Pay cholche</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Payments succeed — pool 200, error ~0%.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            Worst error (latest 30):{" "}
            <span className="font-semibold text-slate-700">{worstErr.toFixed(1)}%</span>
          </p>
        </div>

        {/* 2 — Error */}
        <div
          className={`rounded-xl border p-4 ${
            phase === "error" ? "border-red-300 bg-red-50" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">2 · ERROR</span>
            <span className={pill(phase === "error", "red")}>
              {phase === "error" ? "LIVE NOW" : "next"}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">Pool 200 → 20 — payments fail</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Ledger pool choto hoye jay, 503s ashe, incident khule.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {open.length > 0
              ? `${open.length} open incident${open.length === 1 ? "" : "s"} — latest ${latestOpen?.id} (${latestOpen?.status})`
              : "No open incident right now."}
          </p>
          <button
            onClick={() => run("pool_exhaustion")}
            disabled={busy !== null}
            className="mt-3 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === "pool_exhaustion" ? "Triggering…" : "Trigger error — Pool 200 → 20"}
          </button>
        </div>

        {/* 3 — Fixed */}
        <div
          className={`rounded-xl border p-4 ${
            phase === "fixed" ? "border-emerald-300 bg-emerald-50" : "border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">3 · AI FIX</span>
            <span className={pill(phase === "fixed", "green")}>
              {phase === "fixed" ? "LIVE NOW" : "next"}
            </span>
          </div>
          <p className="mt-2 text-sm font-semibold text-slate-900">Commander fix koreche</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            AI diagnose kore pool 200-te ferot — error ~0%, payments abar thik.
          </p>
          <p className="mt-3 text-xs text-slate-500">
            {resolved.length > 0
              ? `${resolved.length} resolved — latest ${latestResolved?.id}`
              : "No resolved incident yet."}
          </p>
          <button
            onClick={() => run("recover")}
            disabled={busy !== null}
            className="mt-3 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy === "recover" ? "Recovering…" : "Recover — 20 → 200"}
          </button>
        </div>
      </div>

      {last && (
        <p className="mt-4 text-xs text-slate-500">
          Incident {last.id} — {last.status} ·{" "}
          <a
            href={incidentUrl(last.id)}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-slate-900 underline underline-offset-2"
          >
            Open in commander
          </a>
        </p>
      )}
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </section>
  );
}
