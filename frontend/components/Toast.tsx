"use client";

import { useEffect } from "react";
import { IconAlert, IconCheck, IconClose, IconGithub } from "./Icons";
import StatusBadge from "./StatusBadge";

export type ToastData =
  | { kind: "success"; id: string; severity: string; status: string; incidentHref: string; issueHref: string }
  | { kind: "error"; message: string };

/** Small fixed top-right notification card; auto-dismisses after 8 s. */
export default function Toast({ toast, onClose }: { toast: ToastData; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 8000);
    return () => clearTimeout(t);
  }, [toast, onClose]);

  const ok = toast.kind === "success";
  return (
    <div
      role={ok ? "status" : "alert"}
      className="fixed right-4 top-4 z-[60] w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            ok ? "bg-indigo-50 text-indigo-600" : "bg-red-50 text-red-600"
          }`}
        >
          {ok ? <IconCheck width={16} height={16} /> : <IconAlert width={16} height={16} />}
        </span>
        <div className="min-w-0 flex-1">
          {toast.kind === "success" ? (
            <>
              <p className="text-sm font-semibold text-slate-900">
                Incident <span className="font-mono text-xs">{toast.id}</span> created
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <StatusBadge status={toast.severity} />
                <StatusBadge status={toast.status} />
              </div>
              <div className="mt-3 flex gap-2">
                <a
                  href={toast.incidentHref}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Open incident
                </a>
                <a
                  href={toast.issueHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <IconGithub width={13} height={13} />
                  GitHub issue
                </a>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-red-800">Send to AI failed</p>
              <p className="mt-1 break-words text-xs text-red-700">{toast.message}</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          <IconClose width={14} height={14} />
        </button>
      </div>
    </div>
  );
}
