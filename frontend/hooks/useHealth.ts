"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, getHealth } from "../lib/api";
import type { HealthResponse } from "../lib/types";

/** Polls GET /health every 5 s. */
export function useHealth(intervalMs = 5000) {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const refresh = useCallback(async () => {
    try {
      setHealth(await getHealth());
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "UNKNOWN_ERROR", String(e)));
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, intervalMs);
    return () => clearInterval(t);
  }, [refresh, intervalMs]);

  return { health, error, refresh };
}
