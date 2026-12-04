"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MetricPoint } from "../hooks/useMetrics";

/** Live line chart: success % (green) vs error % (red), last 60 points. */
export default function ErrorChart({ points }: { points: MetricPoint[] }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-800">
          Success vs error — live
        </h2>
        <div className="flex gap-4 text-xs">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Success %
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-red-500" />
            Error %
          </span>
        </div>
      </div>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 5, right: 10, bottom: 5, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="t" tick={{ fontSize: 11 }} tickCount={6} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
            <Tooltip formatter={(v) => [`${v}%`, ""]} />
            <Line
              type="monotone"
              dataKey="successPct"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              name="Success %"
            />
            <Line
              type="monotone"
              dataKey="errorPct"
              stroke="#ef4444"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              name="Error %"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {points.length === 0 && (
        <p className="text-center text-xs text-gray-400">
          Waiting for the first metrics poll…
        </p>
      )}
    </div>
  );
}
