import Link from "next/link";
import type { Payment } from "../lib/types";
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

/** Presentation only — takes data as props, never calls the API. */
export default function PaymentTable({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-500">
        No payments yet. Send one from the checkout page.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          <tr>
            <th className="px-4 py-3">Time</th>
            <th className="px-4 py-3">Payer</th>
            <th className="px-4 py-3">Payee</th>
            <th className="px-4 py-3 text-right">Amount</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {payments.map((p) => (
            <tr key={p.id} className="hover:bg-gray-50">
              <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                {formatTime(p.created_at)}
              </td>
              <td className="px-4 py-3 font-mono text-xs">{p.payer_account}</td>
              <td className="px-4 py-3 font-mono text-xs">{p.payee_account}</td>
              <td className="px-4 py-3 text-right font-semibold">
                {formatAmount(p.amount)}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={p.status} />
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/payments/${p.id}`}
                  className="font-medium text-emerald-700 hover:underline"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
