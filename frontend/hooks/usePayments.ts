"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, listPayments } from "../lib/api";
import type { Payment } from "../lib/types";

/** Polls GET /payments every 3 s. Cleans up on unmount. */
export function usePayments(limit = 50, status?: string) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const firstLoad = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const data = await listPayments(limit, status);
      setPayments(data.payments);
      setTotal(data.total);
      setError(null);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "UNKNOWN_ERROR", String(e)));
    } finally {
      setLoading(false);
      firstLoad.current = false;
    }
  }, [limit, status]);

  useEffect(() => {
    setLoading(true);
    refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  return { payments, total, loading, error, refresh };
}
