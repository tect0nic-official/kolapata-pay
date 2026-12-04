using System.Text.Json.Serialization;

namespace KolapataPay.Application.Emitter;

/// <summary>
/// Wire shapes the CHA-BAGAN OPS AI commander consumes.
/// Field names match the commander's fixture format exactly (see the Tectonic repo:
/// tools/make_fixtures.py + the Go fixture loader).
/// </summary>

/// <summary>One request row. Columns: timestamp, route, service, outcome, attempt_number, is_canary, mesh_rejected, latency_ms.</summary>
public sealed record RequestObservation(
    [property: JsonPropertyName("timestamp")] long Timestamp,
    [property: JsonPropertyName("route")] string Route,
    [property: JsonPropertyName("service")] string Service,
    [property: JsonPropertyName("outcome")] string Outcome,
    [property: JsonPropertyName("attempt_number")] int AttemptNumber,
    [property: JsonPropertyName("is_canary")] bool IsCanary,
    [property: JsonPropertyName("mesh_rejected")] bool MeshRejected,
    [property: JsonPropertyName("latency_ms")] long LatencyMs);

/// <summary>Envoy-style metric point, e.g. envoy_cluster_upstream_rq_total for the ledger cluster.</summary>
public sealed record MetricPoint(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("labels")] Dictionary<string, string> Labels,
    [property: JsonPropertyName("window_start")] string WindowStart,
    [property: JsonPropertyName("window_end")] string WindowEnd,
    [property: JsonPropertyName("value")] double Value);

/// <summary>One structured log line.</summary>
public sealed record LogLine(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("timestamp")] string Timestamp,
    [property: JsonPropertyName("service")] string Service,
    [property: JsonPropertyName("level")] string Level,
    [property: JsonPropertyName("message")] string Message,
    [property: JsonPropertyName("trace_id")] string? TraceId,
    [property: JsonPropertyName("response_flags")] string? ResponseFlags,
    [property: JsonPropertyName("upstream_cluster")] string? UpstreamCluster);

/// <summary>One distributed-trace span.</summary>
public sealed record TraceSpan(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("trace_id")] string TraceId,
    [property: JsonPropertyName("span_id")] string SpanId,
    [property: JsonPropertyName("parent_span_id")] string? ParentSpanId,
    [property: JsonPropertyName("service")] string Service,
    [property: JsonPropertyName("span_kind")] string SpanKind,
    [property: JsonPropertyName("status_code")] string StatusCode,
    [property: JsonPropertyName("attributes")] Dictionary<string, object?> Attributes);

/// <summary>A config change event: object + field + old value -&gt; new value. This is what the commander attributes the incident to.</summary>
public sealed record ConfigRevision(
    [property: JsonPropertyName("id")] string Id,
    [property: JsonPropertyName("repository")] string Repository,
    [property: JsonPropertyName("path")] string Path,
    [property: JsonPropertyName("object_kind")] string ObjectKind,
    [property: JsonPropertyName("object_name")] string ObjectName,
    [property: JsonPropertyName("field")] string Field,
    [property: JsonPropertyName("previous_value")] string PreviousValue,
    [property: JsonPropertyName("current_value")] string CurrentValue,
    [property: JsonPropertyName("commit_sha")] string CommitSha,
    [property: JsonPropertyName("author")] string Author,
    [property: JsonPropertyName("committed_at")] string CommittedAt,
    [property: JsonPropertyName("message")] string Message,
    [property: JsonPropertyName("is_emergency")] bool IsEmergency,
    [property: JsonPropertyName("merged_at")] string? MergedAt,
    [property: JsonPropertyName("synced_at")] string? SyncedAt,
    [property: JsonPropertyName("source")] string Source,
    [property: JsonPropertyName("merged_by")] string? MergedBy,
    [property: JsonPropertyName("verb")] string Verb,
    [property: JsonPropertyName("unsigned")] bool Unsigned);
