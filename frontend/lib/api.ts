/**
 * API layer — the ONLY place that talks to the backend (or the mock).
 * No UI code lives here. Pages and hooks call these 9 functions.
 *
 * Contract (v2 sheet, final):
 * - Base URL from NEXT_PUBLIC_API_BASE, default http://localhost:8090.
 *   Never hardcoded anywhere else. :8080 is the commander's Go core.
 * - POST /payments: Idempotency-Key ONLY in the HTTP header (fresh UUID
 *   per submit). The body NEVER contains idempotency_key.
 * - Errors are always the nested envelope {error: {code, message}}.
 *   Callers decide from error.code and show error.message verbatim.
 * - Mock mode is DEFAULT ON (NEXT_PUBLIC_USE_MOCK !== "false").
 *   Flip it off when the real backend is ready — no code change needed.
 */
import { ApiError } from "./errors";
import {
  mockCreatePayment,
  mockGetConfig,
  mockGetHealth,
  mockGetMetrics,
  mockGetPayment,
  mockListPayments,
  mockRefundPayment,
  mockSetPoolSize,
  mockTriggerLoad,
} from "./mock";
import type {
  ConfigResponse,
  CreatePaymentInput,
  HealthResponse,
  LoadResponse,
  MetricsResponse,
  Payment,
} from "./types";

export { ApiError };

const BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8090";
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

export function isMockMode(): boolean {
  return USE_MOCK;
}

export function apiBase(): string {
  return BASE;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      `Backend unreachable — is the gateway running on ${BASE}?`,
    );
  }
  const data = (await res.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
  };
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error?.code ?? "UNKNOWN_ERROR",
      data?.error?.message ?? `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export async function createPayment(input: CreatePaymentInput): Promise<Payment> {
  if (USE_MOCK) return mockCreatePayment(input);
  return req<Payment>("/payments", {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify(input),
  });
}

export async function listPayments(
  limit = 50,
  status?: string,
): Promise<{ payments: Payment[]; total: number }> {
  if (USE_MOCK) return mockListPayments(limit, status);
  const params = new URLSearchParams({ limit: String(limit) });
  if (status) params.set("status", status);
  return req<{ payments: Payment[]; total: number }>(`/payments?${params}`);
}

export async function getPayment(id: string): Promise<Payment> {
  if (USE_MOCK) return mockGetPayment(id);
  return req<Payment>(`/payments/${encodeURIComponent(id)}`);
}

export async function refundPayment(id: string): Promise<Payment> {
  if (USE_MOCK) return mockRefundPayment(id);
  return req<Payment>(`/payments/${encodeURIComponent(id)}/refund`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function getHealth(): Promise<HealthResponse> {
  if (USE_MOCK) return mockGetHealth();
  return req<HealthResponse>("/health");
}

export async function getMetrics(): Promise<MetricsResponse> {
  if (USE_MOCK) return mockGetMetrics();
  // JSON summary — never GET /metrics (OpenMetrics text) from the UI.
  return req<MetricsResponse>("/metrics.json");
}

export async function getConfig(): Promise<ConfigResponse> {
  if (USE_MOCK) return mockGetConfig();
  return req<ConfigResponse>("/admin/config");
}

export async function setPoolSize(n: number): Promise<ConfigResponse> {
  if (USE_MOCK) return mockSetPoolSize(n);
  // Field is ledger_pool_size — NOT pool_size.
  return req<ConfigResponse>("/admin/config", {
    method: "POST",
    body: JSON.stringify({ ledger_pool_size: n }),
  });
}

/**
 * Trigger the burst on the BACKEND. The UI never loops POST /payments
 * itself — the browser opens only ~6 concurrent connections per host,
 * so a browser burst would be fake. Body shape is our proposal for
 * POST /admin/load (backend v2 sheet does not specify it yet):
 * { requests, concurrency }.
 */
export async function triggerLoad(
  requests = 200,
  concurrency = 50,
): Promise<LoadResponse> {
  if (USE_MOCK) return mockTriggerLoad(requests, concurrency);
  return req<LoadResponse>("/admin/load", {
    method: "POST",
    body: JSON.stringify({ requests, concurrency }),
  });
}
