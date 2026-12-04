export type PaymentStatus =
  | "PENDING"
  | "AUTHORIZED"
  | "CAPTURED"
  | "FAILED"
  | "REFUNDED";

export type PaymentMethod = "PayA" | "PayB";

export interface LedgerEntry {
  account_id: string;
  debit: number;
  credit: number;
}

export interface Payment {
  id: string;
  payer_account: string;
  payee_account: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  created_at: string;
  ledger_entries?: LedgerEntry[];
}

export interface CreatePaymentInput {
  payer_account: string;
  payee_account: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  services: Record<string, "ok" | "degraded" | "down">;
}

export interface MetricsResponse {
  total_requests: number;
  success: number;
  errors: number;
  error_rate: number;
  avg_latency_ms: number;
  window_seconds: number;
}

export interface ConfigResponse {
  ledger_pool_size: number;
}

// UI shape — api.ts maps the backend's
// { requested, completed, status_counts, elapsed_ms } to this.
export interface LoadResponse {
  sent: number;
  success: number;
  failed: number;
}
