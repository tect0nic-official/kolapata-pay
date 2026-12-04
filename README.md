# Kolapata Pay — Backend (Boss's part)

The fictional payment system from the CHA-BAGAN OPS AI hackathon story.
**Boss = backend/API. Ahammad = UI/frontend.** The other two friends build the
AI commander on the Tectonic repo — this repo is only the payment system the
commander watches.

One incident, reproduced live: a config commit caps the ledger-service
connection pool `trafficPolicy.connectionPool.tcp.maxConnections` **200 → 20**,
and payments-api starts returning **503s** while every pod is healthy.

**Contract:** this backend implements the **Kolapata Pay — Unified Contract**
exactly (the single source of truth both Boss and Ahammad follow). All JSON is
snake_case; the idempotency key is a header; the config key is
`ledger_pool_size`; the gateway runs on **:8090** (the commander Go core keeps
:8080).

## Architecture — exactly 4 layers, Clean Architecture

| Project | References | Contains |
|---|---|---|
| `KolapataPay.Domain` | **nothing** | `Payment`, `LedgerEntry`, `Account`, `PaymentStatus` (PENDING / AUTHORIZED / CAPTURED / FAILED / REFUNDED), `DomainRules` (sufficient balance, balanced double-entry), `WellKnownAccounts` (Clearing + DemoCustomer, opening balance ৳100,000) |
| `KolapataPay.Application` | Domain only | Use cases `CreatePayment` / `CapturePayment` / `RefundPayment` / `GetPaymentStatus` / `ListPayments`; ports `IPaymentRepository`, `ILedgerRepository`, `IAccountRepository`, `IPspGateway`, `IEventPublisher`, `IConfigStore`, `ILedgerPool`, `IEmitter`, `ILoadRunner`; the 5 emitted shapes |
| `KolapataPay.Infrastructure` | Application + Domain | EF Core + SQLite repositories, `MockPspGateway` (alternates PayA / PayB, declines > ৳1,000,000), `LedgerPool`, `InMemoryConfigStore` (persisted to `data/config.json`), `FileEmitter` (JSONL + compact fixture), `EventPublisher`, `SelfLoadRunner` (backend burst) |
| `KolapataPay.Api` | Application + Infrastructure | ASP.NET Core Web API on **http://localhost:8090** (NOT 8080 — the commander's Go core uses 8080) |

**Dependency rule (Boss):** Domain references nothing. Application references
Domain only. Infrastructure references Application + Domain. Api references
Application + Infrastructure. **Api does NOT reference Domain.**

### Build order (Boss, build it in this order)
1. **Domain first** — entities + rules, no dependencies, compiles alone.
2. **Application** — use cases + ports against Domain.
3. **Infrastructure** — repositories, PSP, pool, config, emitter, load runner.
4. **Api** — controllers + middleware, wires everything together.

## How to run

```powershell
# Windows (Boss's laptop) — .NET 10 SDK required
cd kolapata-pay
dotnet build KolapataPay.slnx -c Release
dotnet src/KolapataPay.Api/bin/Release/net10.0/KolapataPay.Api.dll
# API on http://localhost:8090
```

```bash
# This VM
export PATH="$HOME/workspace/agrolens-verify/dotnet:$PATH"
dotnet build KolapataPay.slnx -c Release
dotnet src/KolapataPay.Api/bin/Release/net10.0/KolapataPay.Api.dll
```

Data lives in `src/KolapataPay.Api/data/` — `kolapata-pay.db` (SQLite, WAL),
`config.json` (pool size, survives restarts), `emitted/*.jsonl` (see below).
The one-click commander fixture is written to
`src/KolapataPay.Api/fixtures/scenario-Kolapata.compact.json` (every 5 s).
Delete `data/` + `fixtures/` for a clean run.

## API (10 endpoints, Unified Contract)

| Method | Path | Result |
|---|---|---|
| `POST` | `/payments` | **Header `Idempotency-Key` required** (missing → 422 `VALIDATION_ERROR`). Body `{amount, currency, payer_account, payee_account}`. 201 CAPTURED (new) / 200 same payment (same key replay) / 422 insufficient balance / **503 `LEDGER_TIMEOUT`** when the pool is exhausted |
| `GET` | `/payments` | 200 `{payments: [...], total}` — newest first; `?limit=50`, `?status=CAPTURED` |
| `GET` | `/payments/{id}` | 200 payment / 404 `PAYMENT_NOT_FOUND` |
| `POST` | `/payments/{id}/refund` | 200 status `REFUNDED` (reverse double-entry); not CAPTURED → 409 `INVALID_STATE` |
| `GET` / `POST` | `/admin/config` | GET the config (`ledger_pool_size`, `ledger_delay_ms`); POST `{"ledger_pool_size": 20, "author": "boss"}` flips it and emits a config Revision |
| `POST` | `/admin/load` | Fire a burst from the backend: `{"count": 200, "amount": 10, "concurrency": 50}` → `{"requested": 200, "completed": 200, "status_counts": {"201": 160, "503": 40}, "elapsed_ms": 7220}` |
| `POST` | `/admin/send-to-ai` | **"Send to AI" button:** POSTs the latest emitted compact fixture to the commander (`POST /scenarios/Kolapata/run`) so the AI opens an incident from live traffic. No body. 200 `{sent, commander_status, commander_url, fixture_bytes, commander_body}` / 404 `FIXTURE_NOT_FOUND` (no fixture yet — retry in a few seconds) / 502 `COMMANDER_UNREACHABLE` / `COMMANDER_TIMEOUT` / `COMMANDER_REJECTED`. Commander base URL: env `COMMANDER_BASE_URL`, else `KolapataPay:CommanderBaseUrl` (default `http://160.25.5.64:8080`) |
| `GET` | `/health` | 200 `{"status": "ok"\|"degraded", "services": {"gateway-edge": "ok", "payments-api": "ok", "ledger-service": "ok"\|"degraded"}}` — ledger-service is "degraded" while its pool is saturated |
| `GET` | `/metrics.json` | JSON for the dashboard: `{total_requests, success, errors, error_rate, success_pct, error_503_pct, avg_latency_ms, window_seconds}` |
| `GET` | `/metrics` | Prometheus/OpenMetrics text: `kolapata_requests_total`, `kolapata_errors_total`, `kolapata_pool_max_connections`, `kolapata_pool_in_use` |

CORS is open (the frontend runs on another origin). Every response carries
`X-Trace-Id`, and the same id appears inside error bodies and the emitted logs.
Error shape everywhere: `{ "error": { "code", "message", "trace_id" } }` with
frozen codes `LEDGER_TIMEOUT`, `INSUFFICIENT_BALANCE`, `INVALID_STATE`,
`PAYMENT_NOT_FOUND`, `VALIDATION_ERROR`. Accounts on the wire are
`acc-rahim` (demo customer) and `acc-shop` (shop / clearing); Guid strings
work too.

## The pool — how the 503s happen

- Ledger work goes through `LedgerPool`, an async gate sized by
  `ledger_pool_size` (default **200**).
- A capture holds one slot for one simulated ledger round-trip
  (`LEDGER_DELAY_MS`, default **800 ms** — the slow-DB act that makes the pool
  fill; change it in `appsettings.json` or `KolapataPay__LedgerDelayMs`).
- If no slot frees within **1000 ms** (pool wait timeout), the capture throws
  `LedgerTimeoutException` and the API returns **503** with error code
  `LEDGER_TIMEOUT`. **The 503 is never hidden.**
- A failed payment is marked FAILED and writes **no** ledger entries.

Why 800 ms and not 500 ms: rehearsal (4 Dec 2026) showed 500 ms gives **zero**
503s — the queue drains at 40/s, so a request waits ~0.75 s, under the 1000 ms
timeout. Per Unified Contract §4 ("spike না এলে delay 500 থেকে 800 ms করো")
the shipped default is 800 ms: the 200-burst then shows ~20% 503s. Never fix
a missing spike by raising the concurrency — raise the delay.

## The 5-step live demo script

```bash
# 1. NORMAL — pool 200, one payment works
curl -s http://localhost:8090/health
curl -s -X POST http://localhost:8090/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: demo-1" \
  -d '{"amount": 50.00, "currency": "BDT", "payer_account": "acc-rahim", "payee_account": "acc-shop"}'
# -> 201 CAPTURED

# 2. THE BAD COMMIT — flip the pool 200 -> 20 (exactly the story's commit)
curl -s -X POST http://localhost:8090/admin/config \
  -H "Content-Type: application/json" \
  -d '{"ledger_pool_size": 20, "author": "farhana.akter@kolapata.example"}'
# -> 200, and a config Revision is emitted (see data/emitted/config_revisions.jsonl)

# 3. MANY REQUESTS — 200 at once, fired from the BACKEND (not the browser:
#    a browser opens only ~6 connections per host, so it can never saturate
#    the pool). The UI's load button calls this same endpoint.
curl -s -X POST http://localhost:8090/admin/load \
  -H "Content-Type: application/json" \
  -d '{"count": 200, "amount": 10, "concurrency": 50}'
# -> {"requested":200,"completed":200,"status_counts":{"201":160,"503":40},"elapsed_ms":7220}
#    (the exact split varies run to run; the point is a clear red spike ~20%.
#     14.2% is the fixture's number, not a live promise — any clear spike
#     over 5% proves the story.)

# 4. LOOK AT THE 503s — never hidden, always LEDGER_TIMEOUT
curl -s http://localhost:8090/metrics.json
# -> {"total_requests":207,"success":167,"errors":40,"error_rate":0.19,...}
# A 503 body looks like this:
# {"error":{"code":"LEDGER_TIMEOUT",
#   "message":"Ledger connection pool exhausted: pool timeout waiting for connection.",
#   "trace_id":"..."}}

# 5. RECOVERY — flip the pool back 20 -> 200
curl -s -X POST http://localhost:8090/admin/config \
  -H "Content-Type: application/json" \
  -d '{"ledger_pool_size": 200, "author": "boss"}'
curl -s -X POST http://localhost:8090/admin/load \
  -H "Content-Type: application/json" \
  -d '{"count": 200, "amount": 10, "concurrency": 50}'
# -> {"requested":200,"completed":200,"status_counts":{"201":200}} — zero new 503s
```

> `tools/loadgen_raw.py` (raw sockets, all connections opened first) still
> works as an outside check, but the demo uses `POST /admin/load` — one click
> from the UI, no extra script on stage.

## Evidence the commander reads (`data/emitted/*.jsonl` + the compact fixture)

Every **/payments** request emits the commander's shapes, with the exact field
names from the fixture format. (Health/metrics/admin calls are not payment
traffic and are not emitted — they would dilute the edge error rate.)

- `request_observations.jsonl` — 8 columns:
  `timestamp, route, service, outcome, attempt_number, is_canary, mesh_rejected, latency_ms`
  (a 503 row has `"outcome":"error"`; `latency_ms` includes the pool wait).
- `metrics.jsonl` — Envoy-style counters:
  `envoy_cluster_upstream_rq_total`, and on a 503
  `envoy_cluster_upstream_cx_overflow`, cluster
  `outbound|8080||ledger-service.payments.svc.cluster.local`.
- `logs.jsonl` — a 503 writes TWO error logs, both `response_flags: "UO"`:
  `"pool timeout waiting for connection"` and, exactly,
  `"reset reason: overflow"` (the replay maps that body to UO — pool overflow,
  not a plain timeout).
- `traces.jsonl` — a 503 writes an ERROR span (`http.status_code: 504`,
  `error.type: timeout`, `response_flags: UF`) — the span still describes the
  timeout itself.
- `config_revisions.jsonl` — every `/admin/config` flip writes a Revision:
  `object_kind: DestinationRule`, `object_name: ledger-service`,
  `field: trafficPolicy.connectionPool.tcp.maxConnections`,
  `previous_value / current_value / commit_sha / author / message / is_emergency / source`.

**One-click commander run:** while the API runs, the emitter rewrites
`fixtures/scenario-Kolapata.compact.json` every 5 seconds — all 5 shapes in
one file (observations/metrics/logs/spans from the last 5 minutes; ALL config
revisions ever, so the flip is never lost). The commander run is just that
file into `POST /scenarios/{id}/run` — or one click on the demo dashboard's
"Send to AI" button, which calls `POST /admin/send-to-ai` (it POSTs the file
for you; the button needs no curl). Check the file's timestamp before the
run: if it is older than ~10 s, the emitter stopped — look at the API log.

Verified on this machine (fresh DB, pool 20, 200-burst): **160×201 + 40×503
(20.0%)**; recovery burst **200×201, zero new 503s**; 407 observation rows,
40 error observations, 40 overflow logs (UO), 40 overflow metrics, 40 error
spans (UF), 2 revisions. Balance check: demo balance ৳96,400 = ৳100,000 −
(160 + 200) × ৳10 — exactly right; 724 ledger entries, debits = credits =
৳3,700; the 40 FAILED payments wrote no ledger entries.

## Rules the code enforces

- **Idempotency:** the `Idempotency-Key` header is the only key — missing
  header → 422. Same key → the same payment back (200), never a second
  charge. Key is unique in the database.
- **Double-entry:** every capture writes Debit (payer) + Credit (payee),
  equal amounts. Every refund writes the exact reverse. A FAILED payment
  writes nothing.
- **Balance:** debits are one atomic SQL update
  (`SET Balance = Balance - @amount WHERE Balance >= @amount`) — 200
  concurrent debits never lose an update.
- **No silent failures:** pool exhaustion is a 503 with `LEDGER_TIMEOUT`;
  client disconnects are not logged as 500s.

## Known notes

- SQLite runs in WAL mode with `synchronous=NORMAL` (set on every connection
  by `SqlitePragmasInterceptor`): on a slow/shared disk, FULL synchronous made
  every commit wait on fsync and 200 concurrent requests took >10 s. For a demo
  database this trade-off is correct.
- The only build warnings are NU1903 (a vulnerability advisory on
  `SQLitePCLRaw.lib.e_sqlite3 2.1.11`, a transitive dependency of EF Core
  10.0.0). Zero errors.
- Not pushed to GitHub. Nothing taken from the Python engine repo.
