/**
 * API layer — the ONLY place that talks to the backend (or the mock).
 * No UI code lives here. Pages and hooks call these 9 functions.
 *
 * Contract (verified against the real C# backend, 4 Dec 2026):
 * - Base URL from NEXT_PUBLIC_API_BASE, default http://localhost:8090.
 *   Never hardcoded anywhere else. :8080 is the commander's Go core.
 * - POST /payments: Idempotency-Key ONLY in the HTTP header (fresh UUID
 *   per submit). The body NEVER contains idempotency_key.
 * - Errors are always the nested envelope {error: {code, message}}.
 *   Callers decide from error.code and show error.message verbatim.
 * - The backend's payment object carries `psp` where the UI expects
 *   `method`, and sends no ledger_entries — toPayment() maps it.
 * - POST /admin/load takes { count, amount, concurrency } and returns
 *   { requested, completed, status_counts, elapsed_ms } — triggerLoad()
 *   maps that to the UI's { sent, success, failed }.
 * - POST /admin/config returns a Revision, not the config — callers must
 *   re-read GET /admin/config for the new pool size.
 * - Mock mode is DEFAULT ON (NEXT_PUBLIC_USE_MOCK !== "false").
 *   One-click override: the header toggle stores "live" / "mock" in
 *   localStorage ("kolapata-pay-mode") and isMockMode() reads it first,
 *   so switching needs no env change, no rebuild, no restart.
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
  PaymentMethod,
} from "./types";


export { ApiError };


const BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8090";

/** One-click Live/Mock override (header toggle, no env change needed).
 *  The toggle stores "live" / "mock" in localStorage ("kolapata-pay-mode").
 *  isMockMode() reads it first and falls back to the env default, and every
 *  API function below calls isMockMode() per call — so a switch takes
 *  effect on the very next request. */
const MODE_KEY = "kolapata-pay-mode";
const ENV_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";


export function isMockMode(): boolean {
  if (typeof window !== "undefined") {
    const saved = window.localStorage.getItem(MODE_KEY);
    if (saved === "live") return false;
    if (saved === "mock") return true;
  }
  return ENV_MOCK;
}


export function setMode(mode: "live" | "mock"): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(MODE_KEY, mode);
  }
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


/**
 * Normalize a backend payment object to the UI's Payment shape.
 * The real backend returns `psp` (PayA/PayB, chosen by its mock PSP) where
 * the UI reads `method`, and it never sends ledger_entries.
 */
function toPayment(raw: Record<string, unknown>): Payment {
  return {
    id: String(raw.id ?? ""),
    payer_account: String(raw.payer_account ?? ""),
    payee_account: String(raw.payee_account ?? ""),
    amount: Number(raw.amount ?? 0),
    currency: String(raw.currency ?? "BDT"),
    method: (raw.psp as PaymentMethod | undefined) ?? "PayA",
    status: raw.status as Payment["status"],
    created_at: String(raw.created_at ?? ""),
    ledger_entries: Array.isArray(raw.ledger_entries)
      ? (raw.ledger_entries as Payment["ledger_entries"])
      : undefined,
  };
}


export async function createPayment(input: CreatePaymentInput): Promise<Payment> {
  if (isMockMode()) return mockCreatePayment(input);
  const raw = await req<Record<string, unknown>>("/payments", {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: JSON.stringify(input),
  });
  return toPayment(raw);
}


export async function listPayments(
  limit = 50,
  status?: string,
): Promise<{ payments: Payment[]; total: number }> {
  if (isMockMode()) return mockListPayments(limit, status);
  const params = new URLSearchParams({ limit: String(limit) });
  if (status) params.set("status", status);
  const data = await req<{
    payments: Record<string, unknown>[];
    total: number;
  }>(`/payments?${params}`);
  return { payments: data.payments.map(toPayment), total: data.total };
}


export async function getPayment(id: string): Promise<Payment> {
  if (isMockMode()) return mockGetPayment(id);
  const raw = await req<Record<string, unknown>>(
    `/payments/${encodeURIComponent(id)}`,
  );
  return toPayment(raw);
}


export async function refundPayment(id: string): Promise<Payment> {
  if (isMockMode()) return mockRefundPayment(id);
  const raw = await req<Record<string, unknown>>(
    `/payments/${encodeURIComponent(id)}/refund`,
    {
      method: "POST",
    },
  );
  return toPayment(raw);
}


export async function getHealth(): Promise<HealthResponse> {
  if (isMockMode()) return mockGetHealth();
  return req<HealthResponse>("/health");
}


export async function getMetrics(): Promise<MetricsResponse> {
  if (isMockMode()) return mockGetMetrics();
  return req<MetricsResponse>("/metrics.json");
}


export async function getConfig(): Promise<ConfigResponse> {
  if (isMockMode()) return mockGetConfig();
  return req<ConfigResponse>("/admin/config");
}


export async function setPoolSize(n: number): Promise<ConfigResponse> {
  if (isMockMode()) return mockSetPoolSize(n);
  // Field is ledger_pool_size — NOT pool_size.
  // NOTE: the real backend returns a Revision here, not the config —
  // callers must re-read GET /admin/config for the new pool size.
  return req<ConfigResponse>("/admin/config", {
    method: "POST",
    body: JSON.stringify({ ledger_pool_size: n }),
  });
}


/**
 * Trigger the burst on the BACKEND. The UI never loops POST /payments
 * itself — the browser opens only ~6 concurrent connections per host,
 * so a browser burst would be fake.
 *
 * Backend contract (verified in the C# code): POST /admin/load takes
 * { count, amount, concurrency } (missing fields default to 200 / 10 / 50)
 * and returns { requested, completed, status_counts, elapsed_ms }.
 * That shape is mapped here to the UI's { sent, success, failed }.
 */
export async function triggerLoad(
  requests = 200,
  concurrency = 50,
): Promise<LoadResponse> {
  if (isMockMode()) return mockTriggerLoad(requests, concurrency);
  const data = await req<{
    requested: number;
    completed: number;
    status_counts: Record<string, number>;
    elapsed_ms: number;
  }>("/admin/load", {
    method: "POST",
    body: JSON.stringify({ count: requests, amount: 10, concurrency }),
  });
  const counts = data.status_counts ?? {};
  return {
    sent: data.requested ?? 0,
    success: counts["201"] ?? 0,
    failed: (counts["503"] ?? 0) + (counts["ERR"] ?? 0),
  };
}


/**
 * Send the latest emitted fixture to the AI commander.
 * Backend contract: POST /admin/send-to-ai (no body) reads
 * fixtures/scenario-Kolapata.compact.json and POSTs it to the
 * commander at POST /scenarios/Kolapata/run. Returns what the
 * commander answered. No mock branch on purpose: in mock mode
 * there is no real fixture, so the button is hidden instead
 * of faking a send (see DemoPanel).
 */
export async function sendToAi(): Promise<{
  sent: boolean;
  commander_status?: number;
  commander_url?: string;
  fixture_bytes?: number;
  commander_body?: string;
  message?: string;
}> {
  if (isMockMode()) {
    return { sent: false, message: "Mock mode — live backend lagbe" };
  }
  return req<{
    sent: boolean;
    commander_status?: number;
    commander_url?: string;
    fixture_bytes?: number;
    commander_body?: string;
  }>("/admin/send-to-ai", {
    method: "POST",
  });
}
