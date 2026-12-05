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

## Backend

The app talks directly to the incident commander (default `http://160.25.5.64:8080`,
override with `NEXT_PUBLIC_API_BASE`). Requests send `X-Role: operator`; "Send to AI"
builds the Kolapata fixture client-side and POSTs it to `/scenarios/Kolapata/run`.
