import type { PaymentStatus } from "../lib/types";

const STYLES: Record<PaymentStatus, string> = {
  PENDING: "bg-yellow-100 text-yellow-800 border-yellow-300",
  AUTHORIZED: "bg-blue-100 text-blue-800 border-blue-300",
  CAPTURED: "bg-green-100 text-green-800 border-green-300",
  FAILED: "bg-red-100 text-red-800 border-red-300",
  REFUNDED: "bg-purple-100 text-purple-800 border-purple-300",
};

/** Status badge — colours are fixed by the v2 sheet. */
export default function StatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STYLES[status]}`}
    >
      {status}
    </span>
  );
}
