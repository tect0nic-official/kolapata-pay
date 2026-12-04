"use client";

import { useEffect, useState } from "react";
import { ApiError, getConfig, setPoolSize } from "../lib/api";

/**
 * Demo control panel — pool size switch.
 * Calls POST /admin/config with {ledger_pool_size} (never pool_size).
 */
export default function DemoPanel({ onPoolChange }: { onPoolChange?: (n: number) => void }) {
  const [pool, setPool] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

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

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-gray-800">Demo control panel</h2>
      <p className="mt-1 text-xs text-gray-500">
        Demo only — kept separate from the normal user view.
      </p>

      <div className="mt-4 flex items-center gap-3">
        <span className="text-sm text-gray-600">Ledger pool size:</span>
        <span className="rounded-md bg-gray-100 px-3 py-1 font-mono text-lg font-bold text-gray-900">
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
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Trigger incident: pool 200 → 20
        </button>
        <button
          onClick={() => change(200)}
          disabled={busy || pool === 200}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Recover: back to 200
        </button>
        <button
          onClick={load}
          disabled={busy}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-40"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}
