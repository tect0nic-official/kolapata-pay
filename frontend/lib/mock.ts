/**
 * Mock backend — in-memory stand-in for the real Kolapata Pay gateway.
 *
 * Runs in the browser tab (mock mode, default ON). It implements the same
 * 9 endpoints as the real API and simulates the full demo incident:
 *
 *   pool 200 + load        -> all green, ~0% errors
 *   pool 200 -> 20 + load  -> error_rate ~10-25%, ledger-service degraded,
 *                             FAILED payments appear in the list
 *   pool 20 -> 200         -> errors decay back to ~0% as new traffic succeeds
 *
 * State resets on page refresh. When the real backend is ready, flip
 * NEXT_PUBLIC_USE_MOCK=false and none of this code is used.
 */
import { ApiError } from "./errors";
import type {
  ConfigResponse,
  CreatePaymentInput,
  HealthResponse,
  LoadResponse,
  MetricsResponse,
  Payment,
  PaymentMethod,
} from "./types";

const WINDOW_SIZE = 200; // outcomes kept for the rolling error rate
const WINDOW_SECONDS = 300;

interface Account {
  id: string;
  owner: string;
  balance: number;
}

const ACCOUNTS: Record<string, Account> = {
  "acc-rahim": { id: "acc-rahim", owner: "Rahim", balance: 10000 },
  "acc-karim": { id: "acc-karim", owner: "Karim", balance: 10000 },
  "acc-shop": { id: "acc-shop", owner: "Karim Store", balance: 25000 },
  "acc-boss": { id: "acc-boss", owner: "Boss", balance: 50000 },
  "acc-tania": { id: "acc-tania", owner: "Tania", balance: 8000 },
};

export const SEED_ACCOUNTS = Object.values(ACCOUNTS).map((a) => a.id);

let poolSize = 200;
let seq = 1042;

// Rolling window of outcomes: 1 = success, 0 = error.
let windowOutcomes: number[] = [];
// Cumulative counters (so the dashboard is never empty).
let totalRequests = 1284;
let successCount = 1266;
let errorCount = 18;

function seedWindow() {
  windowOutcomes = [];
  for (let i = 0; i < 120; i++) windowOutcomes.push(1);
  for (let i = 0; i < 2; i++) windowOutcomes.push(0);
}

function nowIso(offsetMs = 0): string {
  return new Date(Date.now() - offsetMs).toISOString();
}

function makePayment(
  payer: string,
  payee: string,
  amount: number,
  method: PaymentMethod,
  status: Payment["status"],
  createdAt: string,
): Payment {
  const id = `pay-${(seq++).toString(16)}`;
  const ledger_entries =
    status === "FAILED"
      ? []
      : [
          { account_id: payer, debit: amount, credit: 0 },
          { account_id: payee, debit: 0, credit: amount },
        ];
  return {
    id,
    payer_account: payer,
    payee_account: payee,
    amount,
    currency: "BDT",
    method,
    status,
    created_at: createdAt,
    ledger_entries,
  };
}

let payments: Payment[] = [
  makePayment("acc-rahim", "acc-shop", 1250, "PayA", "CAPTURED", nowIso(9 * 60_000)),
  makePayment("acc-karim", "acc-shop", 500, "PayB", "CAPTURED", nowIso(7 * 60_000)),
  makePayment("acc-boss", "acc-tania", 2000, "PayA", "CAPTURED", nowIso(5 * 60_000)),
  makePayment("acc-rahim", "acc-shop", 750, "PayA", "CAPTURED", nowIso(3 * 60_000)),
  makePayment("acc-karim", "acc-shop", 3200, "PayB", "REFUNDED", nowIso(2 * 60_000)),
  makePayment("acc-tania", "acc-shop", 900, "PayA", "CAPTURED", nowIso(60_000)),
];

seedWindow();

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function recordOutcome(ok: boolean) {
  windowOutcomes.push(ok ? 1 : 0);
  if (windowOutcomes.length > WINDOW_SIZE) windowOutcomes.shift();
  totalRequests += 1;
  if (ok) successCount += 1;
  else errorCount += 1;
}

function errorRate(): number {
  if (windowOutcomes.length === 0) return 0;
  const fails = windowOutcomes.filter((x) => x === 0).length;
  return fails / windowOutcomes.length;
}

function randomAccount(except?: string): string {
  const ids = SEED_ACCOUNTS.filter((id) => id !== except);
  return ids[Math.floor(Math.random() * ids.length)];
}

function randomAmount(): number {
  const amounts = [100, 250, 500, 750, 1000, 1250, 2000, 3200, 5000];
  return amounts[Math.floor(Math.random() * amounts.length)];
}

/** Simulate one poll tick of background traffic. */
function tickTraffic() {
  const n = 12 + Math.floor(Math.random() * 9); // 12-20 requests per tick
  const failChance = poolSize === 20 ? 0.22 : 0.01;
  for (let i = 0; i < n; i++) recordOutcome(Math.random() >= failChance);
}

export async function mockGetMetrics(): Promise<MetricsResponse> {
  await delay(80);
  tickTraffic();
  const avgLatency =
    poolSize === 20
      ? Math.round(180 + Math.random() * 250)
      : Math.round(35 + Math.random() * 60);
  return {
    total_requests: totalRequests,
    success: successCount,
    errors: errorCount,
    error_rate: Number(errorRate().toFixed(4)),
    avg_latency_ms: avgLatency,
    window_seconds: WINDOW_SECONDS,
  };
}

export async function mockGetHealth(): Promise<HealthResponse> {
  await delay(60);
  const degraded = poolSize === 20;
  return {
    status: degraded ? "degraded" : "ok",
    services: {
      "gateway-edge": "ok",
      "payments-api": "ok",
      "ledger-service": degraded ? "degraded" : "ok",
    },
  };
}

export async function mockGetConfig(): Promise<ConfigResponse> {
  await delay(60);
  return { ledger_pool_size: poolSize };
}

export async function mockSetPoolSize(n: number): Promise<ConfigResponse> {
  await delay(120);
  poolSize = n;
  return { ledger_pool_size: poolSize };
}

export async function mockListPayments(
  limit = 50,
  status?: string,
): Promise<{ payments: Payment[]; total: number }> {
  await delay(120);
  let list = [...payments].sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (status) list = list.filter((p) => p.status === status);
  return { payments: list.slice(0, limit), total: list.length };
}

export async function mockGetPayment(id: string): Promise<Payment> {
  await delay(120);
  const found = payments.find((p) => p.id === id);
  if (!found) throw new ApiError(404, "PAYMENT_NOT_FOUND", `No payment with id ${id}`);
  return found;
}

export async function mockCreatePayment(input: CreatePaymentInput): Promise<Payment> {
  await delay(220);
  if (!input.amount || input.amount <= 0) {
    throw new ApiError(422, "VALIDATION_ERROR", "Amount must be greater than 0");
  }
  const payer = ACCOUNTS[input.payer_account];
  if (!payer) {
    throw new ApiError(422, "VALIDATION_ERROR", `Unknown payer account ${input.payer_account}`);
  }
  if (!ACCOUNTS[input.payee_account]) {
    throw new ApiError(422, "VALIDATION_ERROR", `Unknown payee account ${input.payee_account}`);
  }
  if (input.amount > payer.balance) {
    throw new ApiError(402, "INSUFFICIENT_BALANCE", "Payer balance is less than the amount");
  }
  // Pool collapsed: ~18% of payments time out at the ledger.
  if (poolSize === 20 && Math.random() < 0.18) {
    const failed = makePayment(
      input.payer_account,
      input.payee_account,
      input.amount,
      input.method,
      "FAILED",
      nowIso(),
    );
    payments.push(failed);
    recordOutcome(false);
    throw new ApiError(
      503,
      "LEDGER_TIMEOUT",
      "pool timeout waiting for connection",
    );
  }
  payer.balance -= input.amount;
  ACCOUNTS[input.payee_account].balance += input.amount;
  const payment = makePayment(
    input.payer_account,
    input.payee_account,
    input.amount,
    input.method,
    "CAPTURED",
    nowIso(),
  );
  payments.push(payment);
  recordOutcome(true);
  return payment;
}

export async function mockRefundPayment(id: string): Promise<Payment> {
  await delay(200);
  const payment = payments.find((p) => p.id === id);
  if (!payment) {
    throw new ApiError(404, "PAYMENT_NOT_FOUND", `No payment with id ${id}`);
  }
  if (payment.status !== "CAPTURED") {
    throw new ApiError(
      409,
      "INVALID_STATE",
      `Only a CAPTURED payment can be refunded (current: ${payment.status})`,
    );
  }
  payment.status = "REFUNDED";
  payment.ledger_entries = [
    { account_id: payment.payee_account, debit: payment.amount, credit: 0 },
    { account_id: payment.payer_account, debit: 0, credit: payment.amount },
  ];
  ACCOUNTS[payment.payee_account].balance -= payment.amount;
  ACCOUNTS[payment.payer_account].balance += payment.amount;
  return payment;
}

/**
 * Simulate the backend burst: `requests` payments sent by 50 concurrent
 * workers. Fail rate ~18% while the pool is 20, ~1% while it is 200.
 * Returns the outcome so the UI can show what happened.
 */
export async function mockTriggerLoad(
  requests = 200,
  concurrency = 50,
): Promise<LoadResponse> {
  await delay(150);
  const failChance = poolSize === 20 ? 0.18 : 0.01;
  let success = 0;
  let failed = 0;
  // Process in concurrent-worker-sized chunks to mirror the backend.
  for (let start = 0; start < requests; start += concurrency) {
    const chunk = Math.min(concurrency, requests - start);
    for (let i = 0; i < chunk; i++) {
      const payer = randomAccount("acc-shop");
      const amount = randomAmount();
      const ok = Math.random() >= failChance;
      if (ok) {
        success += 1;
        payments.push(
          makePayment(payer, "acc-shop", amount, Math.random() < 0.5 ? "PayA" : "PayB", "CAPTURED", nowIso()),
        );
      } else {
        failed += 1;
        payments.push(
          makePayment(payer, "acc-shop", amount, Math.random() < 0.5 ? "PayA" : "PayB", "FAILED", nowIso()),
        );
      }
      recordOutcome(ok);
    }
    // Small pause between worker waves so the burst feels live.
    await delay(60);
  }
  // Keep the list bounded; oldest payments drop off.
  if (payments.length > 400) payments = payments.slice(-400);
  return { sent: requests, success, failed };
}
