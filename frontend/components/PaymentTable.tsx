import { useMemo, useState } from "react";
import Link from "next/link";
import type { Payment } from "../lib/types";
import { IconCard, IconChevronLeft, IconChevronRight, IconClock, IconSearch, IconTag, IconUser, IconWallet } from "./Icons";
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

export function formatAmount(amount: number): string {
  return `৳${amount.toLocaleString("en-GB")}`;
}

const PAGE_SIZE = 10;

function Avatar({ name }: { name: string }) {
  const letter = (name.replace(/^acc-/, "")[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600"
    >
      {letter}
    </span>
  );
}

/** Presentation only — takes data as props, never calls the API.
 *  Search + pagination are local to the rows it is given. */
export default function PaymentTable({ payments }: { payments: Payment[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) =>
      [p.id, p.payer_account, p.payee_account, p.status, p.method, String(p.amount)]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [payments, query]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(start, start + PAGE_SIZE);

  if (payments.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
        No payments yet. Send one from the checkout page.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 className="text-base font-semibold text-slate-900">Payments list</h2>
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
            aria-label="Search payments"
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
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconCard width={13} height={13} />Payer</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconUser width={13} height={13} />Payee</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconClock width={13} height={13} />Time</span></th>
              <th className="px-4 py-3 text-right"><span className="inline-flex items-center gap-1.5"><IconWallet width={13} height={13} />Amount</span></th>
              <th className="px-4 py-3"><span className="inline-flex items-center gap-1.5"><IconTag width={13} height={13} />Status</span></th>
              <th className="px-4 py-3 pr-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                <td className="py-3 pl-5">
                  <input type="checkbox" aria-label={`Select ${p.id}`} className="h-4 w-4 rounded border-slate-300 accent-indigo-600" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                      <IconCard width={16} height={16} />
                    </span>
                    <div className="leading-tight">
                      <div className="font-mono text-xs font-medium text-slate-800">{p.payer_account}</div>
                      <div className="text-[11px] text-slate-400">{p.method}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={p.payee_account} />
                    <span className="font-mono text-xs text-slate-600">{p.payee_account}</span>
                  </div>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                  {formatTime(p.created_at)}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                  {formatAmount(p.amount)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="px-4 py-3 pr-5 text-right">
                  <Link
                    href={`/payments/${p.id}`}
                    className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  No payments match your search.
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
    </div>
  );
}
