"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError, listIncidents } from "../lib/api";
import type { Incident } from "../lib/types";

/** Polls GET /incidents every 5 s. Cleans up on unmount. */
export function useIncidents(intervalMs = 5000) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await listIncidents();
      setIncidents(
        [...(Array.isArray(data) ? data : [])].sort((a, b) =>
          String(b.created_at).localeCompare(String(a.created_at)),
        ),
      );
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "UNKNOWN_ERROR", String(e)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, intervalMs);
    return () => clearInterval(t);
  }, [refresh, intervalMs]);

  return { incidents, loading, error, refresh };
}
