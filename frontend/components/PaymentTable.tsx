import { useMemo, useState } from "react";
import { hasIssue, issueSearchUrl } from "../lib/api";
import type { Incident } from "../lib/types";
import { IconAlert, IconCard, IconChevronLeft, IconChevronRight, IconClock, IconGithub, IconSearch, IconTag, IconUser } from "./Icons";
import IncidentDrawer from "./IncidentDrawer";
import StatusBadge from "./StatusBadge";

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

const PAGE_SIZE = 10;

function Avatar({ name }: { name: string }) {
  const letter = (name[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600"
    >
      {letter}
    </span>
  );
}

/** Incident catalog table. Presentation only — takes data as props, never calls the API.
 *  Search + pagination are local to the rows it is given. */
export default function PaymentTable({ incidents }: { incidents: Incident[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return incidents;
    return incidents.filter((p) =>
      [p.id, p.service, p.status]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [incidents, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  if (incidents.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
        No incidents yet. Click Send to AI on the dashboard.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">Incidents list</h2>
        <div className="relative w-full max-w-xs">
          <IconSearch
            width={16}
            height={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search…"
            aria-label="Search incidents"
            className="w-full rounded-full border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="w-10 py-3 pl-5">
                <input type="checkbox" aria-label="Select all" className="h-4 w-4 rounded border-slate-300 accent-indigo-600" />
              </th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconCard width={13} height={13} />Incident</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconUser width={13} height={13} />Service</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconAlert width={13} height={13} />Severity</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconTag width={13} height={13} />Status</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconClock width={13} height={13} />Created</span></th>
              <th className="px-4 py-3 pr-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id} onClick={() => setOpenId(p.id)} className="cursor-pointer transition-colors hover:bg-slate-50/80">
                <td className="py-3 pl-5" onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" aria-label={`Select ${p.id}`} className="h-4 w-4 rounded border-slate-300 accent-indigo-600" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <IconCard width={16} height={16} />
                    </span>
                    <div className="leading-tight">
                      <div className="font-mono text-xs font-medium text-slate-800">{p.id}</div>
                      <div className="text-[11px] text-slate-400">{p.scenario}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={p.service} />
                    <span className="font-mono text-xs text-slate-600">{p.service}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={p.severity} />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                  {formatTime(p.created_at)}
                </td>
                <td className="px-4 py-3 pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-3">
                    {hasIssue(p.status) && (
                      <a
                        href={issueSearchUrl(p.id)}
                        target="_blank"
                        rel="noreferrer"
                        title="Find GitHub issue"
                        aria-label={`GitHub issue for ${p.id}`}
                        className="text-slate-400 hover:text-slate-800"
                      >
                        <IconGithub width={16} height={16} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpenId(p.id)}
                      className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                    >
                      View
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  No incidents match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
        <span>
          Viewing {filtered.length === 0 ? 0 : start + 1}-{start + rows.length} of{" "}
          {filtered.length} results
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            disabled={current <= 1}
            aria-label="Previous page"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
          >
            <IconChevronLeft width={16} height={16} />
          </button>
          {Array.from({ length: pageCount }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === pageCount || Math.abs(n - current) <= 1)
            .map((n, i, arr) => (
              <span key={n} className="flex items-center gap-1">
                {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
                <button
                  type="button"
                  onClick={() => setPage(n)}
                  aria-current={n === current ? "page" : undefined}
                  className={`h-8 min-w-8 rounded-lg px-2 text-sm font-medium ${
                    n === current
                      ? "bg-indigo-600 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {n}
                </button>
              </span>
            ))}
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            disabled={current >= pageCount}
            aria-label="Next page"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
          >
            <IconChevronRight width={16} height={16} />
          </button>
        </div>
      </div>
      {openId && <IncidentDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
