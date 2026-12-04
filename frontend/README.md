# Kolapata Pay — Frontend (Ahammad)

Next.js App Router + TypeScript + Tailwind + Recharts.
Fictional payment platform built for the live hackathon demo:
checkout, payment list, live dashboard, demo control panel.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000 — it redirects to `/dashboard`.

## Mock mode (default ON)

No backend exists yet, so the app runs against an in-memory mock
(`lib/mock.ts`) that simulates the full 5-step demo:

1. Dashboard green, load button → all success.
2. "Trigger incident: pool 200 → 20" → ledger-service degraded.
3. Load again → error rate spikes to ~10–25%, FAILED payments appear.
4. Watch the commander (separate system) detect it.
5. "Recover: back to 200" → error rate falls back to ~0%.

Mock state lives in the browser tab. Refreshing the page resets it.

## Flip to the real backend

When Tahmidul's backend is ready:

```bash
NEXT_PUBLIC_USE_MOCK=false NEXT_PUBLIC_API_BASE=http://localhost:8090 npm run dev
```

Or edit `.env.local`. No code change needed — `lib/api.ts` switches
between mock and real fetch. The API base is never hardcoded in code;
the only default is `http://localhost:8090` (gateway, NOT `:8080` —
that port is the commander's Go core).

## Verify the mock incident flow (no browser needed)

```bash
npm run verify-mock
```

Checks: baseline ~0% errors → pool 20 + load → 10–25% errors,
ledger degraded → recover → back to ~0%.

## Pages

- `/pay` — checkout (Idempotency-Key only in the HTTP header)
- `/payments` — list, polls every 3 s
- `/payments/[id]` — detail + refund (CAPTURED only, confirm dialog)
- `/dashboard` — metrics (polls every 2 s), live chart, health dots,
  demo panel (pool switch + load trigger)

## Contract

See the v2 frontend sheet. 9 endpoints, all in `lib/api.ts`.
Errors are always the nested envelope `{error: {code, message}}`.
The UI never loops `POST /payments` from the browser — the load
button only triggers `POST /admin/load` and the backend sends the burst.
