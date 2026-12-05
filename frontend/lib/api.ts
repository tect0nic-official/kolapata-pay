/**
 * API layer — talks directly to the incident-commander backend.
 * Every request sends X-Role: operator; mutations also send Idempotency-Key.
 */
import { ApiError } from "./errors";
import type { HealthResponse, Incident, IncidentDetail, SendToAiResult, ServiceInfo } from "./types";

export { ApiError };

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://mu.tect0nic.com/api";

export const COMMANDER_UI = "https://mu.tect0nic.com";

export function apiBase(): string {
  return BASE;
}

export function incidentUrl(id: string): string {
  return `${COMMANDER_UI}/incidents/${encodeURIComponent(id)}`;
}

export const ISSUE_REPO = "tect0nic-official/mu-ai-builders-hackathon-2026";

/** GitHub issue search URL that finds the auto-filed issue by incident id. */
export function issueSearchUrl(id: string): string {
  return `https://github.com/${ISSUE_REPO}/issues?q=${encodeURIComponent(`is:issue ${id} in:title`)}`;
}

/** Statuses for which an issue is auto-filed. */
export function hasIssue(status: string): boolean {
  return status === "NEEDS_REVIEW" || status === "ESCALATED";
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { "X-Role": "operator", ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", `Backend unreachable — is the commander running on ${BASE}?`);
  }
  const data = (await res.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string } | string;
    message?: string;
  };
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(
      res.status,
      (typeof e === "object" && e?.code) || "UNKNOWN_ERROR",
      (typeof e === "object" ? e?.message : e) ?? data?.message ?? `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export function getHealth(): Promise<HealthResponse> {
  return req<HealthResponse>("/health");
}

export function getServices(): Promise<ServiceInfo[]> {
  return req<ServiceInfo[]>("/services");
}

export function listIncidents(): Promise<Incident[]> {
  return req<Incident[]>("/incidents");
}

export function getIncident(id: string): Promise<IncidentDetail> {
  return req<IncidentDetail>(`/incidents/${encodeURIComponent(id)}`);
}

function buildKolapataFixture(opts?: { errorPct?: number; poolFrom?: string; poolTo?: string; title?: string }) {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  const start = now - 5 * 60_000;
  const ROWS = 120;
  const rows: Array<[string, string, string, string, number, boolean, boolean, number]> = [];
  for (let i = 0; i < ROWS; i++) {
    const t = start + Math.floor((i * (now - start)) / ROWS);
    const error = Math.random() < (opts?.errorPct ?? 0.6);
    const latency = error ? 800 + Math.floor(Math.random() * 1700) : 40 + Math.floor(Math.random() * 160);
    rows.push([iso(t), "/v1/payments/charge", "payments-api", error ? "error" : "ok", 1, false, false, latency]);
  }
  const edge = "gateway-edge";
  return {
    scenario: "Kolapata",
    title: opts?.title ?? "Kolapata Pay live demo",
    window: { start: iso(start), end: iso(now), requests_per_second: 1, step_seconds: 1 },
    context: {
      edge_path: edge,
      decision_time: iso(now),
      services: ["gateway-edge", "payments-api", "ledger-service"].map((id) => ({
        id,
        owner: "kolapata-pay",
        edge_path: edge,
      })),
    },
    request_observations: {
      columns: ["timestamp", "route", "service", "outcome", "attempt_number", "is_canary", "mesh_rejected", "latency_ms"],
      rows,
    },
    metric_series: [],
    log_lines: [],
    trace_spans: [],
    config_revisions: [
      {
        id: "CFG-900",
        repository: "kolapata/infra",
        path: "mesh/ledger.yaml",
        object_kind: "DestinationRule",
        object_name: "ledger-service",
        field: "trafficPolicy.connectionPool.tcp.maxConnections",
        previous_value: opts?.poolFrom ?? "200",
        current_value: opts?.poolTo ?? "20",
        commit_sha: "d1ff00d",
        author: "boss@kolapata.example",
        committed_at: iso(start),
        is_emergency: false,
        merged_at: iso(now),
        synced_at: iso(now),
        source: "gitops",
        merged_by: "boss@kolapata.example",
        verb: "update",
        unsigned: false,
      },
    ],
  };
}

/** Build the Kolapata fixture client-side and run it through the commander. */
export async function sendToAi(): Promise<SendToAiResult> {
  const inc = await req<Incident>("/scenarios/Kolapata/run", {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID(), "Content-Type": "application/json" },
    body: JSON.stringify(buildKolapataFixture()),
  });
  return { id: inc.id, status: inc.status, severity: inc.severity };
}

export type ScenarioKind = "pool_exhaustion" | "recover" | "latency_spike" | "canary_bad_deploy" | "partial_outage";
export async function triggerScenario(kind: ScenarioKind): Promise<SendToAiResult> {
  const opts =
    kind === "recover"
      ? { errorPct: 0.02, poolFrom: "20", poolTo: "200", title: "Recover: pool 20 -> 200" }
      : kind === "latency_spike"
        ? { errorPct: 0.3, poolFrom: "200", poolTo: "50", title: "Latency spike" }
        : kind === "canary_bad_deploy"
          ? { errorPct: 0.4, poolFrom: "200", poolTo: "20", title: "Canary bad deploy" }
          : kind === "partial_outage"
            ? { errorPct: 0.85, poolFrom: "200", poolTo: "5", title: "Partial outage" }
            : { errorPct: 0.65, poolFrom: "200", poolTo: "20", title: "Ledger pool exhaustion 200 -> 20" };
  const inc = await req<Incident>("/scenarios/Kolapata/run", {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID(), "Content-Type": "application/json" },
    body: JSON.stringify(buildKolapataFixture(opts)),
  });
  return { id: inc.id, status: inc.status, severity: inc.severity };
}
