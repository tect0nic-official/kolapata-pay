"use client";

import { useEffect, useState } from "react";
import { ApiError, getConfig, isMockMode, sendToAi, setPoolSize } from "../lib/api";

/**
 * Demo control panel — pool size switch.
 * Calls POST /admin/config with {ledger_pool_size} (never pool_size).
 * "Send to AI" posts the latest emitted fixture to the commander
 * via POST /admin/send-to-ai (mock mode shows a friendly stub).
 */
export default function DemoPanel({ onPoolChange }: { onPoolChange?: (n: number) => void }) {
  const [pool, setPool] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [aiMsg, setAiMsg] = useState<string | null>(null);
  const [aiSent, setAiSent] = useState(false);

  async function load() {
    try {
      const cfg = await getConfig();
      setPool(cfg.ledger_pool_size);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setLoaded(true);
    }
  }

  // Load current pool size once on mount.
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function change(n: number) {
    setBusy(true);
    setError(null);
    try {
      await setPoolSize(n);
      // POST /admin/config returns a Revision (no ledger_pool_size), so
      // re-read the real value instead of trusting the POST response.
      const cfg = await getConfig();
      setPool(cfg.ledger_pool_size);
      onPoolChange?.(cfg.ledger_pool_size);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function sendToAiNow() {
    setBusy(true);
    setError(null);
    setAiMsg(null);
    setAiSent(false);
    if (isMockMode()) {
      setAiSent(true);
      setAiMsg("Mock: would POST the live fixture to the commander.");
      setBusy(false);
      return;
    }
    try {
      const r = await sendToAi();
      if (r.sent) {
        setAiSent(true);
        setAiMsg("AI-ke pathano hoyeche — commander-e incident khulbe.");
      } else {
        setAiMsg(r.message ?? "Pathano jayni.");
      }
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
        Demo only — kept separate from the normal user view.
      </p>

      <div className="mt-4 flex items-center gap-3">
        <span className="text-sm text-slate-600">Ledger pool size:</span>
        <span className="rounded-lg bg-slate-100 px-3 py-1 font-mono text-lg font-bold text-slate-900">
          {loaded ? pool : "…"}
        </span>
        {pool === 20 && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
            INCIDENT
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => change(20)}
          disabled={busy || pool === 20}
          className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Trigger incident: pool 200 → 20
        </button>
        <button
          onClick={() => change(200)}
          disabled={busy || pool === 200}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Recover: back to 200
        </button>
        <button
          onClick={load}
          disabled={busy}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          Refresh
        </button>
        <button
          onClick={sendToAiNow}
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Send to AI
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {aiMsg && (
        <p className="mt-3 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-700">
          {aiMsg}{" "}
          {aiSent && (
            <a
              href="http://160.25.5.64/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline"
            >
              Commander UI-te dekho
            </a>
          )}
        </p>
      )}
    </div>
  );
}
