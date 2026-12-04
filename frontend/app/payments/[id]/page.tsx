"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import StatusBadge from "../../../components/StatusBadge";
import { formatAmount, formatTime } from "../../../components/PaymentTable";
import { ApiError, getPayment, refundPayment } from "../../../lib/api";
import type { Payment } from "../../../lib/types";

/** Payment detail — status timeline + refund (CAPTURED only, confirm dialog).
 *  Polls GET /payments/{id} every 3 s. */

const TIMELINE = ["PENDING", "AUTHORIZED", "CAPTURED"] as const;

export default function PaymentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [confirmingRefund, setConfirmingRefund] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const p = await getPayment(id);
      setPayment(p);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "UNKNOWN_ERROR", String(e)));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  async function doRefund() {
    setRefunding(true);
    setNotice(null);
    setActionError(null);
    try {
      const p = await refundPayment(id);
      setPayment(p);
      setConfirmingRefund(false);
      setNotice("Refunded — reverse ledger entries written.");
    } catch (e) {
      setActionError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setRefunding(false);
    }
  }

  if (loading) return <p className="py-8 text-center text-slate-500">Loading payment…</p>;

  if (error || !payment) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="font-semibold text-red-800">Could not load this payment</p>
        <p className="mt-1 text-sm text-red-700">{error?.message ?? "Unknown error"}</p>
        <button
          onClick={() => router.push("/payments")}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Back to payments
        </button>
      </div>
    );
  }

  const stepIndex =
    payment.status === "FAILED"
      ? -1
      : payment.status === "REFUNDED"
        ? TIMELINE.length
        : TIMELINE.indexOf(payment.status as (typeof TIMELINE)[number]);

  return (
    <div className="mx-auto max-w-2xl">
      <button
        onClick={() => router.push("/payments")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
      >
        Back to payments
      </button>

      <div className="mt-3 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-mono text-lg font-bold">{payment.id}</h1>
          <StatusBadge status={payment.status} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-slate-500">Payer</dt>
            <dd className="font-mono">{payment.payer_account}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Payee</dt>
            <dd className="font-mono">{payment.payee_account}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Amount</dt>
            <dd className="font-semibold">{formatAmount(payment.amount)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Method</dt>
            <dd>{payment.method}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Created</dt>
            <dd>{formatTime(payment.created_at)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Currency</dt>
            <dd>{payment.currency}</dd>
          </div>
        </dl>

        {/* Status timeline */}
        <h2 className="mt-6 text-sm font-semibold text-slate-800">Journey</h2>
        {payment.status === "FAILED" ? (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            This payment failed — the ledger timed out while the pool was
            collapsed (LEDGER_TIMEOUT). No money moved.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {TIMELINE.map((step, i) => {
              const done = i < stepIndex || payment.status === "REFUNDED";
              const current = i === stepIndex && payment.status !== "REFUNDED";
              return (
                <li key={step} className="flex items-center gap-3 text-sm">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${
                      done ? "bg-emerald-500" : current ? "bg-indigo-600" : "bg-slate-300"
                    }`}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span className={done || current ? "font-medium" : "text-slate-400"}>
                    {step}
                  </span>
                </li>
              );
            })}
            {payment.status === "REFUNDED" && (
              <li className="flex items-center gap-3 text-sm">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-xs font-bold text-white">
                  ✓
                </span>
                <span className="font-medium">REFUNDED</span>
              </li>
            )}
          </ol>
        )}

        {/* Ledger entries */}
        {payment.ledger_entries && payment.ledger_entries.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-800">Ledger entries</h2>
            <table className="mt-2 w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-1">Account</th>
                  <th className="py-1 text-right">Debit</th>
                  <th className="py-1 text-right">Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payment.ledger_entries.map((e, i) => (
                  <tr key={i}>
                    <td className="py-1 font-mono text-xs">{e.account_id}</td>
                    <td className="py-1 text-right">{e.debit > 0 ? formatAmount(e.debit) : "—"}</td>
                    <td className="py-1 text-right">{e.credit > 0 ? formatAmount(e.credit) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Refund */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          {payment.status === "CAPTURED" && !confirmingRefund && (
            <button
              onClick={() => setConfirmingRefund(true)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >
              Refund this payment
            </button>
          )}
          {payment.status === "CAPTURED" && confirmingRefund && (
            <div className="rounded-lg bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-800">
                Refund {formatAmount(payment.amount)} to {payment.payer_account}? A reverse
                ledger entry will be written.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={doRefund}
                  disabled={refunding}
                  className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  {refunding ? "Refunding…" : "Yes, refund"}
                </button>
                <button
                  onClick={() => setConfirmingRefund(false)}
                  disabled={refunding}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {payment.status !== "CAPTURED" && (
            <p className="text-sm text-slate-500">
              Refund is only available for CAPTURED payments.
            </p>
          )}
          {notice && (
            <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {notice}
            </p>
          )}
          {actionError && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {actionError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
