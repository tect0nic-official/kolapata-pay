/**
 * Verifies the mock incident flow without a browser:
 *   baseline ~0% errors
 *   -> set pool 20 + trigger load 200
 *   -> error_rate lands in 0.10-0.25, ledger-service degraded
 *   -> set pool 200, let traffic flow
 *   -> error_rate decays back under 0.05
 * Also checks: create (CAPTURED), 503 path exists, refund only on CAPTURED,
 * list endpoint, config round-trip.
 *
 * Run: npm run verify-mock
 */
import {
  mockCreatePayment,
  mockGetConfig,
  mockGetHealth,
  mockGetMetrics,
  mockListPayments,
  mockRefundPayment,
  mockSetPoolSize,
  mockTriggerLoad,
} from "../lib/mock";

function check(name: string, ok: boolean, detail = ""): void {
  const mark = ok ? "PASS" : "FAIL";
  console.log(`[${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  console.log("Kolapata Pay mock verification\n");

  // 1. Baseline: pool 200, errors ~0%.
  const cfg0 = await mockGetConfig();
  check("config default pool is 200", cfg0.ledger_pool_size === 200, `got ${cfg0.ledger_pool_size}`);
  const m0 = await mockGetMetrics();
  check("baseline error_rate < 5%", m0.error_rate < 0.05, `error_rate=${m0.error_rate}`);
  const h0 = await mockGetHealth();
  check(
    "baseline health ok, ledger ok",
    h0.status === "ok" && h0.services["ledger-service"] === "ok",
    JSON.stringify(h0.services),
  );

  // 2. Normal payment works.
  const p1 = await mockCreatePayment({
    payer_account: "acc-rahim",
    payee_account: "acc-shop",
    amount: 500,
    currency: "BDT",
    method: "PayA",
  });
  check("create payment -> CAPTURED", p1.status === "CAPTURED", p1.id);
  check("create payment has 2 ledger entries", (p1.ledger_entries ?? []).length === 2);

  // 3. Refund works only on CAPTURED.
  const refunded = await mockRefundPayment(p1.id);
  check("refund CAPTURED -> REFUNDED", refunded.status === "REFUNDED");
  let refundFailed = false;
  try {
    await mockRefundPayment(p1.id);
  } catch (e) {
    refundFailed = (e as Error).message.includes("Only a CAPTURED");
  }
  check("refund REFUNDED -> 409 INVALID_STATE", refundFailed);

  // 4. Trigger incident: pool 20 + load 200.
  await mockSetPoolSize(20);
  const cfg1 = await mockGetConfig();
  check("pool switch to 20", cfg1.ledger_pool_size === 20);
  const load = await mockTriggerLoad(200, 50);
  check(
    "burst sent 200",
    load.sent === 200 && load.success + load.failed === 200,
    `success=${load.success} failed=${load.failed}`,
  );
  const m1 = await mockGetMetrics();
  check(
    "incident error_rate 10-25%",
    m1.error_rate >= 0.1 && m1.error_rate <= 0.25,
    `error_rate=${m1.error_rate}`,
  );
  const h1 = await mockGetHealth();
  check(
    "incident health degraded, ledger degraded",
    h1.status === "degraded" && h1.services["ledger-service"] === "degraded",
    JSON.stringify(h1.services),
  );
  const list1 = await mockListPayments(50, "FAILED");
  check("FAILED payments appear in list", list1.total > 0, `failed=${list1.total}`);

  // 5. Recover: pool 200, traffic flows, error rate decays.
  await mockSetPoolSize(200);
  for (let i = 0; i < 12; i++) await mockGetMetrics(); // ~12 poll ticks of clean traffic
  const m2 = await mockGetMetrics();
  check("recovered error_rate < 5%", m2.error_rate < 0.05, `error_rate=${m2.error_rate}`);
  const h2 = await mockGetHealth();
  check("recovered health ok", h2.status === "ok");

  console.log("\nDone.");
}

main().catch((e) => {
  console.error("verify-mock crashed:", e);
  process.exit(1);
});
