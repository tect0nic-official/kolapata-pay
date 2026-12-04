"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, createPayment, isMockMode } from "../../lib/api";
import { SEED_ACCOUNTS } from "../../lib/mock";
import type { PaymentMethod } from "../../lib/types";

/** Checkout — POST /payments. Idempotency-Key goes ONLY in the HTTP
 *  header (the api layer sets it). Double-click is blocked while
 *  submitting, so one payment can never be sent twice. */
export default function PayPage() {
  const router = useRouter();
  /** The real backend only seeds acc-rahim + acc-shop; the mock has 5. */
  const accountOptions = isMockMode()
    ? SEED_ACCOUNTS
    : ["acc-rahim", "acc-shop"];
  const [payer, setPayer] = useState("acc-rahim");
  const [payee, setPayee] = useState("acc-shop");
  const [amount, setAmount] = useState("1250");
  const [method, setMethod] = useState<PaymentMethod>("PayA");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const payment = await createPayment({
        payer_account: payer,
        payee_account: payee,
        amount: Number(amount),
        currency: "BDT",
        method,
      });
      router.push(`/payments/${payment.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ code: err.code, message: err.message });
      } else {
        setError({ code: "UNKNOWN_ERROR", message: String(err) });
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Send a payment</h1>
      <p className="mt-1 text-sm text-slate-500">
        Fictional money — the payment is written to the ledger and shows up
        in the list and on the dashboard.
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">
            {error.code === "LEDGER_TIMEOUT"
              ? "Service busy — please retry"
              : "Payment failed"}
          </p>
          <p className="mt-1 text-sm text-red-700">{error.message}</p>
          <p className="mt-1 font-mono text-xs text-red-500">code: {error.code}</p>
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label htmlFor="payer" className="block text-sm font-medium text-slate-700">
            Payer account
          </label>
          <select
            id="payer"
            value={payer}
            onChange={(e) => setPayer(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          >
            {accountOptions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="payee" className="block text-sm font-medium text-slate-700">
            Payee account
          </label>
          <select
            id="payee"
            value={payee}
            onChange={(e) => setPayee(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          >
            {accountOptions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="amount" className="block text-sm font-medium text-slate-700">
            Amount (BDT)
          </label>
          <input
            id="amount"
            type="number"
            min={1}
            step={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            required
          />
        </div>

        <div>
          <label htmlFor="method" className="block text-sm font-medium text-slate-700">
            Method (mock PSP)
          </label>
          <select
            id="method"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="PayA">PayA</option>
            <option value="PayB">PayB</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "Sending…" : `Pay ৳${Number(amount || 0).toLocaleString("en-GB")}`}
        </button>
      </form>
    </div>
  );
}
