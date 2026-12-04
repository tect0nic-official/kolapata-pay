"use client";

import { useState } from "react";
import PaymentTable from "../../components/PaymentTable";
import { usePayments } from "../../hooks/usePayments";
import type { PaymentStatus } from "../../lib/types";

/** Payment list — polls GET /payments every 3 s, with a manual refresh. */
export default function PaymentsPage() {
  const [status, setStatus] = useState<string | undefined>(undefined);
  const { payments, total, loading, error, refresh } = usePayments(50, status);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Payments</h1>
          <p className="mt-1 text-sm text-slate-500">
            {total} payment{total === 1 ? "" : "s"} · auto-refreshes every 3 seconds
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={status ?? ""}
            onChange={(e) => setStatus(e.target.value || undefined)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {(["PENDING", "AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"] as PaymentStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ),
            )}
          </select>
          <button
            onClick={refresh}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Backend unreachable</p>
          <p className="mt-1 text-sm text-red-700">{error.message}</p>
          <button
            onClick={refresh}
            className="mt-2 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      <div className="mt-6">
        {loading && payments.length === 0 ? (
          <p className="py-8 text-center text-slate-500">Loading payments…</p>
        ) : (
          <PaymentTable payments={payments} />
        )}
      </div>
    </div>
  );
}
