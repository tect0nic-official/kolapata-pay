"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, getHealth, getMetrics } from "../lib/api";
import type { HealthResponse, MetricsResponse } from "../lib/types";

export interface MetricPoint {
  t: string;
  successPct: number;
  errorPct: number;
}

const MAX_POINTS = 60;

/** Polls GET /metrics.json + GET /health every 2 s. Keeps the last 60
 *  chart points. Cleans up on unmount. */
export function useMetrics() {
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [points, setPoints] = useState<MetricPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [m, h] = await Promise.all([getMetrics(), getHealth()]);
      setMetrics(m);
      setHealth(h);
      setError(null);
      const now = new Date();
      const label = now.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      const successPct = Number(((1 - m.error_rate) * 100).toFixed(1));
      const errorPct = Number((m.error_rate * 100).toFixed(1));
      setPoints((prev) => [...prev, { t: label, successPct, errorPct }].slice(-MAX_POINTS));
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "UNKNOWN_ERROR", String(e)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [refresh]);

  return { metrics, health, points, loading, error, refresh };
}
