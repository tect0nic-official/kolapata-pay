"use client";

import { useState } from "react";
import { ApiError, incidentUrl, issueSearchUrl, sendToAi } from "../lib/api";
import { IconSend } from "./Icons";
import Toast, { type ToastData } from "./Toast";

/** Demo control panel — "Send to AI" builds the Kolapata fixture client-side
 *  and runs it through the commander (POST /scenarios/Kolapata/run). */
export default function DemoPanel({ onSent }: { onSent?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);

  async function send() {
    setBusy(true);
    setToast(null);
    try {
      const r = await sendToAi();
      setToast({
        kind: "success",
        id: r.id,
        severity: r.severity,
        status: r.status,
        incidentHref: incidentUrl(r.id),
        issueHref: issueSearchUrl(r.id),
      });
      onSent?.();
    } catch (e) {
      setToast({ kind: "error", message: e instanceof ApiError ? e.message : String(e) });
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
          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconSend width={15} height={15} />
          {busy ? "Sending…" : "Send to AI"}
        </button>
      </div>

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
