import { useMemo, useState } from "react";
import { hasIssue, issueSearchUrl } from "../lib/api";
import type { Incident } from "../lib/types";
import { IconCard, IconCaretDown, IconCaretUp, IconChevronLeft, IconChevronRight, IconDownload, IconGithub } from "./Icons";
import { useSearch } from "./SearchContext";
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

type SortKey = "created" | "severity" | "status" | "service";

function sortValue(p: Incident, key: SortKey): string {
  return key === "created" ? String(p.created_at) : key === "severity" ? p.severity : key === "status" ? p.status : p.service;
}

function SortTh({
  label,
  k,
  sort,
  onSort,
  className = "",
}: {
  label: string;
  k?: SortKey;
  sort: { key: SortKey; dir: "asc" | "desc" } | null;
  onSort: (k: SortKey) => void;
  className?: string;
}) {
  const on = k && sort?.key === k;
  return (
    <th className={`px-4 py-2.5 font-medium ${className}`} aria-sort={on ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined}>
      {k ? (
        <button type="button" onClick={() => onSort(k)} className="inline-flex items-center gap-1 hover:text-slate-700">
          {label}
          <span className="flex flex-col -space-y-1.5">
            <IconCaretUp width={10} height={10} className={on && sort!.dir === "asc" ? "text-slate-800" : "text-slate-300"} />
            <IconCaretDown width={10} height={10} className={on && sort!.dir === "desc" ? "text-slate-800" : "text-slate-300"} />
          </span>
        </button>
      ) : (
        label
      )}
    </th>
  );
}

function Avatar({ name }: { name: string }) {
  const letter = (name[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-xs font-semibold text-orange-600"
    >
      {letter}
    </span>
  );
}

/** Incident catalog table. Presentation only — takes data as props, never calls the API.
 *  Search + pagination are local to the rows it is given. */
export default function PaymentTable({ incidents }: { incidents: Incident[] }) {
  const { query } = useSearch();
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = !q
      ? incidents
      : incidents.filter((p) =>
          [p.id, p.service, p.status, p.severity, p.scenario].join(" ").toLowerCase().includes(q),
        );
    if (!sort) return base;
    const m = sort.dir === "asc" ? 1 : -1;
    return [...base].sort((a, b) => m * sortValue(a, sort.key).localeCompare(sortValue(b, sort.key)));
  }, [incidents, query, sort]);

  const onSort = (key: SortKey) => {
    setPage(1);
    setSort((s) => (s?.key === key ? (s.dir === "asc" ? { key, dir: "desc" } : null) : { key, dir: "asc" }));
  };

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
        <span className="text-xs text-slate-400">{filtered.length} results</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/70 text-xs text-slate-400">
            <tr>
              <th className="w-10 py-2.5 pl-5">
                <input type="checkbox" aria-label="Select all" className="h-4 w-4 rounded border-slate-300 accent-orange-500" />
              </th>
              <SortTh label="Incident" sort={sort} onSort={onSort} k="created" />
              <SortTh label="Service" k="service" sort={sort} onSort={onSort} />
              <SortTh label="Severity" k="severity" sort={sort} onSort={onSort} />
              <SortTh label="Status" k="status" sort={sort} onSort={onSort} />
              <SortTh label="Created" k="created" sort={sort} onSort={onSort} />
              <SortTh label="Action" sort={sort} onSort={onSort} className="pr-5 text-right" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id} onClick={() => setOpenId(p.id)} className="cursor-pointer transition-colors hover:bg-slate-50/80">
                <td className="py-3 pl-5" onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" aria-label={`Select ${p.id}`} className="h-4 w-4 rounded border-slate-300 accent-orange-600" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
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
                      className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900"
                    >
                      <IconDownload width={14} height={14} />
                      View
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  No incidents match your filters.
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
                      ? "bg-slate-900 text-white"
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
