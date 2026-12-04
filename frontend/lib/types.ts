export type IncidentStatus =
  | "DETECTED"
  | "ATTRIBUTING"
  | "ATTRIBUTED"
  | "PLANNING"
  | "AWAITING_APPROVAL"
  | "EXECUTING"
  | "VERIFYING"
  | "RESOLVED"
  | "NEEDS_REVIEW"
  | "ESCALATED";

export interface Indicator {
  raw_error_rate?: number;
  burn_rate?: number;
  user_visible?: boolean;
  [k: string]: unknown;
}

export interface Incident {
  id: string;
  scenario: string;
  service: string;
  summary?: string;
  status: IncidentStatus;
  severity: string;
  processing_state?: string;
  indicator?: Indicator;
  budget_consumed_fraction?: number;
  created_at: string;
  [k: string]: unknown;
}

export type CheckStatus = "up" | "down" | "unknown";

export interface HealthResponse {
  status: "ok" | "degraded" | "down";
  time?: string;
  checks: Record<string, { status: CheckStatus; latency_ms?: number; detail?: string }>;
}

export interface ServiceInfo {
  name: string;
  owner_team: string;
  edge_path: boolean;
}

export interface SendToAiResult {
  id: string;
  status: string;
  severity: string;
}

export interface EvidenceItem {
  label?: string;
  kind?: string;
  ref?: string;
  summary?: string;
  [k: string]: unknown;
}

export interface Attribution {
  object_kind?: string;
  object_name?: string;
  field?: string;
  previous_value?: unknown;
  current_value?: unknown;
  author?: string;
  confidence?: number | string;
  narrative?: string;
  admin_summary?: string;
  evidence?: EvidenceItem[];
  ruled_out?: unknown[];
  [k: string]: unknown;
}

export interface IncidentDetail extends Incident {
  attribution?: Attribution;
  admin_summary?: string;
  narrative?: string;
}
