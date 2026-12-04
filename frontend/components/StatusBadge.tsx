const STYLES: Record<string, { pill: string; dot: string }> = {
  DETECTED: { pill: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
  ATTRIBUTING: { pill: "bg-sky-50 text-sky-700 ring-sky-600/20", dot: "bg-sky-500" },
  ATTRIBUTED: { pill: "bg-sky-50 text-sky-700 ring-sky-600/20", dot: "bg-sky-500" },
  PLANNING: { pill: "bg-sky-50 text-sky-700 ring-sky-600/20", dot: "bg-sky-500" },
  AWAITING_APPROVAL: { pill: "bg-violet-50 text-violet-700 ring-violet-600/20", dot: "bg-violet-500" },
  EXECUTING: { pill: "bg-indigo-50 text-indigo-700 ring-indigo-600/20", dot: "bg-indigo-500" },
  VERIFYING: { pill: "bg-indigo-50 text-indigo-700 ring-indigo-600/20", dot: "bg-indigo-500" },
  RESOLVED: { pill: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  NEEDS_REVIEW: { pill: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
  ESCALATED: { pill: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
  "SEV-1": { pill: "bg-red-50 text-red-700 ring-red-600/20", dot: "bg-red-500" },
  "SEV-2": { pill: "bg-amber-50 text-amber-700 ring-amber-600/20", dot: "bg-amber-500" },
};
const FALLBACK = { pill: "bg-slate-50 text-slate-700 ring-slate-600/20", dot: "bg-slate-400" };

/** Status / severity pill — one colour per value. */
export default function StatusBadge({ status }: { status: string }) {
  const s = STYLES[status] ?? FALLBACK;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}
