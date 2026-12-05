"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getIncident, hasIssue, incidentUrl, issueSearchUrl } from "../lib/api";
import type { IncidentDetail } from "../lib/types";
import { IconClose, IconGithub } from "./Icons";
import StatusBadge from "./StatusBadge";

function fmt(v: unknown): string {
  if (v === undefined || v === null || v === "") return "—";
  return typeof v === "string" ? v : JSON.stringify(v);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </section>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="mt-0.5 text-lg font-semibold text-slate-900">{value}</div>
    </div>
  );
}

/** Right-side slide-out showing GET /incidents/<id>. */
export default function IncidentDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const [data, setData] = useState<IncidentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    setData(null);
    getIncident(id)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [id, tick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const a = data?.attribution;
  const burn = data?.indicator?.burn_rate;
  const err = data?.indicator?.raw_error_rate;
  const budget = data?.budget_consumed_fraction;
  const narrative = a?.admin_summary ?? a?.narrative ?? data?.admin_summary ?? data?.narrative;
  const evidence = a?.evidence ?? [];
  const ruledOut = a?.ruled_out ?? [];

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Incident ${id}`}
        className="absolute right-0 top-0 flex h-full w-full max-w-[480px] flex-col bg-slate-50 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Incident</div>
            <div className="truncate font-mono text-sm font-semibold text-slate-900">{id}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <IconClose width={18} height={18} />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {loading && <p className="py-10 text-center text-sm text-slate-500">Loading incident…</p>}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm font-semibold text-red-800">Could not load incident</p>
              <p className="mt-1 text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={() => setTick((t) => t + 1)}
                className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          )}

          {data && (
            <>
              <div>
                <p className="text-sm text-slate-800">{data.summary ?? "No summary."}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={data.severity} />
                  <StatusBadge status={data.status} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-600">
                    {data.service}
                  </span>
                  {hasIssue(data.status) && (
                    <a
                      href={issueSearchUrl(data.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <IconGithub width={12} height={12} />
                      GitHub issue
                    </a>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Kpi label="Burn rate" value={burn === undefined ? "—" : `${burn.toFixed(1)}x`} />
                <Kpi
                  label={data.indicator?.user_visible ? "User-visible err" : "Error rate"}
                  value={err === undefined ? "—" : `${(err * 100).toFixed(1)}%`}
                />
                <Kpi label="Budget used" value={budget === undefined ? "—" : `${(budget * 100).toFixed(0)}%`} />
              </div>

              <Section title="Attribution">
                {a ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm">
                    <div className="font-mono text-xs text-slate-800">
                      {fmt(a.object_kind)} / {fmt(a.object_name)}
                    </div>
                    <div className="text-xs text-slate-500">
                      Field: <span className="font-mono text-slate-700">{fmt(a.field)}</span>
                    </div>
                    <div className="font-mono text-xs">
                      <span className="text-slate-500">{fmt(a.previous_value)}</span>
                      <span className="mx-1.5 text-orange-600">→</span>
                      <span className="font-semibold text-slate-900">{fmt(a.current_value)}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 text-xs text-slate-500">
                      <span>Author: <span className="text-slate-700">{fmt(a.author)}</span></span>
                      <span>
                        Confidence:{" "}
                        <span className="text-slate-700">
                          {typeof a.confidence === "number" ? `${Math.round(a.confidence * (a.confidence <= 1 ? 100 : 1))}%` : fmt(a.confidence)}
                        </span>
                      </span>
                    </div>
                    {narrative && <p className="border-t border-slate-100 pt-2 text-sm text-slate-700">{narrative}</p>}
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">No attribution yet.</p>
                )}
              </Section>

              <Section title={`Evidence (${evidence.length})`}>
                {evidence.length === 0 ? (
                  <p className="text-sm text-slate-400">No evidence recorded.</p>
                ) : (
                  <ul className="space-y-2">
                    {evidence.map((ev, i) => (
                      <li key={i} className="rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-800">{fmt(ev.label)}</span>
                          {ev.kind && (
                            <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700">
                              {ev.kind}
                            </span>
                          )}
                        </div>
                        {ev.ref && <div className="mt-0.5 break-all font-mono text-[11px] text-slate-400">{ev.ref}</div>}
                        {ev.summary && <p className="mt-1 text-xs text-slate-600">{ev.summary}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              {ruledOut.length > 0 && (
                <Section title="Ruled out">
                  <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">
                    {ruledOut.map((r, i) => (
                      <li key={i}>{fmt(r)}</li>
                    ))}
                  </ul>
                </Section>
              )}
            </>
          )}
        </div>

        <footer className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-3">
          <a
            href={incidentUrl(id)}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-orange-600 hover:text-orange-700 hover:underline"
          >
            Open in commander ↗
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
        </footer>
      </aside>
    </div>
  );
}
