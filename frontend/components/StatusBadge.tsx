import type { PaymentStatus } from "../lib/types";

const STYLES: Record<PaymentStatus, { pill: string; dot: string }> = {
  PENDING: { pill: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  AUTHORIZED: { pill: "bg-sky-50 text-sky-700 ring-sky-600/20", dot: "bg-sky-500" },
  CAPTURED: { pill: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  FAILED: { pill: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
  REFUNDED: { pill: "bg-violet-50 text-violet-700 ring-violet-600/20", dot: "bg-violet-500" },
};

/** Status pill — one colour per status. */
export default function StatusBadge({ status }: { status: PaymentStatus }) {
  const s = STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}
