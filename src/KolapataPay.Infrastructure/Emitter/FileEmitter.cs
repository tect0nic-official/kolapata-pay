using System.Text.Json;
using System.Text.Json.Nodes;
using KolapataPay.Application.Emitter;
using KolapataPay.Application.Ports;

namespace KolapataPay.Infrastructure.Emitter;

/// <summary>
/// Writes the commander's 5 data shapes as JSON lines under data/emitted/:
/// request_observations, metrics, logs, traces, config_revisions.
/// A fixture converter (or the OTLP replay path) reads these files to feed the AI system.
/// Also keeps a rolling 5-minute in-memory buffer of every shape and can write
/// the one-click compact fixture (fixtures/scenario-Kolapata.compact.json).
/// </summary>
public sealed class FileEmitter : IEmitter
{
    private static readonly TimeSpan SnapshotWindow = TimeSpan.FromMinutes(5);
    private static readonly string[] ObservationColumns =
        ["timestamp", "route", "service", "outcome", "attempt_number", "is_canary", "mesh_rejected", "latency_ms"];

    private readonly object _lock = new();
    private long _totalRequests;
    private long _totalErrors;
    private long _totalLatencyMs;
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = false };

    private readonly List<(DateTimeOffset At, RequestObservation Item)> _observations = [];
    private readonly List<(DateTimeOffset At, MetricPoint Item)> _metrics = [];
    private readonly List<(DateTimeOffset At, LogLine Item)> _logs = [];
    private readonly List<(DateTimeOffset At, TraceSpan Item)> _spans = [];
    private readonly List<ConfigRevision> _revisions = [];

    public FileEmitter()
    {
        StartedAt = DateTimeOffset.UtcNow;
        Directory.CreateDirectory(KolapataPaths.EmittedDir);
    }

    public long TotalRequests => Interlocked.Read(ref _totalRequests);
    public long TotalErrors => Interlocked.Read(ref _totalErrors);
    public long TotalLatencyMs => Interlocked.Read(ref _totalLatencyMs);
    public DateTimeOffset StartedAt { get; }

    public void EmitObservation(RequestObservation observation)
    {
        Interlocked.Increment(ref _totalRequests);
        if (observation.Outcome == "error") Interlocked.Increment(ref _totalErrors);
        Interlocked.Add(ref _totalLatencyMs, observation.LatencyMs);
        lock (_lock)
        {
            _observations.Add((DateTimeOffset.UtcNow, observation));
            Prune(_observations);
        }
        Append("request_observations.jsonl", observation);
    }

    public void EmitMetric(MetricPoint metric)
    {
        lock (_lock)
        {
            _metrics.Add((DateTimeOffset.UtcNow, metric));
            Prune(_metrics);
        }
        Append("metrics.jsonl", metric);
    }

    public void EmitLog(LogLine log)
    {
        lock (_lock)
        {
            _logs.Add((DateTimeOffset.UtcNow, log));
            Prune(_logs);
        }
        Append("logs.jsonl", log);
    }

    public void EmitSpan(TraceSpan span)
    {
        lock (_lock)
        {
            _spans.Add((DateTimeOffset.UtcNow, span));
            Prune(_spans);
        }
        Append("traces.jsonl", span);
    }

    public void EmitRevision(ConfigRevision revision)
    {
        lock (_lock) _revisions.Add(revision); // revisions are never windowed: the commander needs the flip to attribute
        Append("config_revisions.jsonl", revision);
    }

    public void WriteCompactSnapshot(string path)
    {
        List<RequestObservation> observations;
        List<MetricPoint> metrics;
        List<LogLine> logs;
        List<TraceSpan> spans;
        List<ConfigRevision> revisions;
        lock (_lock)
        {
            Prune(_observations);
            Prune(_metrics);
            Prune(_logs);
            Prune(_spans);
            observations = _observations.Select(e => e.Item).ToList();
            metrics = _metrics.Select(e => e.Item).ToList();
            logs = _logs.Select(e => e.Item).ToList();
            spans = _spans.Select(e => e.Item).ToList();
            revisions = _revisions.ToList();
        }

        var now = DateTimeOffset.UtcNow;
        var windowStart = now - SnapshotWindow;

        var rows = new JsonArray();
        foreach (var o in observations)
        {
            rows.Add(new JsonArray(
                o.Timestamp, o.Route, o.Service, o.Outcome,
                o.AttemptNumber, o.IsCanary, o.MeshRejected, o.LatencyMs));
        }

        var metricSeries = new JsonArray();
        foreach (var m in metrics)
        {
            var labels = new JsonObject();
            foreach (var (k, v) in m.Labels) labels[k] = v;
            metricSeries.Add(new JsonObject
            {
                ["name"] = m.Name,
                ["labels"] = labels,
                ["window_start"] = m.WindowStart,
                ["window_end"] = m.WindowEnd,
                ["value"] = m.Value,
            });
        }

        var logLines = new JsonArray();
        foreach (var l in logs)
        {
            logLines.Add(new JsonObject
            {
                ["id"] = l.Id,
                ["timestamp"] = l.Timestamp,
                ["service"] = l.Service,
                ["level"] = l.Level,
                ["message"] = l.Message,
                ["trace_id"] = l.TraceId,
                ["response_flags"] = l.ResponseFlags,
                ["upstream_cluster"] = l.UpstreamCluster,
            });
        }

        var traceSpans = new JsonArray();
        foreach (var s in spans)
        {
            // Typed implicit conversions (not JsonValue.Create(object)): a
            // boxed value created via Create(object) needs a TypeInfoResolver
            // at write time and breaks ToJsonString — this was the bug that
            // stopped the compact fixture updating after the first 503.
            var attrs = new JsonObject();
            foreach (var (k, v) in s.Attributes)
            {
                attrs[k] = v switch
                {
                    null => null,
                    string str => str,
                    int i => i,
                    long l => l,
                    double d => d,
                    bool b => b,
                    _ => v.ToString(),
                };
            }
            traceSpans.Add(new JsonObject
            {
                ["id"] = s.Id,
                ["trace_id"] = s.TraceId,
                ["span_id"] = s.SpanId,
                ["parent_span_id"] = s.ParentSpanId,
                ["service"] = s.Service,
                ["span_kind"] = s.SpanKind,
                ["status_code"] = s.StatusCode,
                ["attributes"] = attrs,
            });
        }

        var configRevisions = new JsonArray();
        foreach (var r in revisions)
        {
            configRevisions.Add(new JsonObject
            {
                ["id"] = r.Id,
                ["repository"] = r.Repository,
                ["path"] = r.Path,
                ["object_kind"] = r.ObjectKind,
                ["object_name"] = r.ObjectName,
                ["field"] = r.Field,
                ["previous_value"] = r.PreviousValue,
                ["current_value"] = r.CurrentValue,
                ["commit_sha"] = r.CommitSha,
                ["author"] = r.Author,
                ["committed_at"] = r.CommittedAt,
                ["message"] = r.Message,
                ["is_emergency"] = r.IsEmergency,
                ["merged_at"] = r.MergedAt,
                ["synced_at"] = r.SyncedAt,
                ["source"] = r.Source,
                ["merged_by"] = r.MergedBy,
                ["verb"] = r.Verb,
                ["unsigned"] = r.Unsigned,
            });
        }

        var columns = new JsonArray();
        foreach (var c in ObservationColumns) columns.Add(c);

        var doc = new JsonObject
        {
            ["scenario"] = "Kolapata",
            ["title"] = "Kolapata Pay live demo — ledger pool exhaustion",
            ["window"] = new JsonObject
            {
                ["start"] = windowStart.ToString("o"),
                ["end"] = now.ToString("o"),
                ["requests_per_second"] = observations.Count / (int)SnapshotWindow.TotalSeconds,
                ["step_seconds"] = 1,
            },
            ["context"] = new JsonObject
            {
                ["edge_path"] = "gateway-edge",
                ["decision_time"] = now.ToString("o"),
                ["services"] = new JsonArray(
                    new JsonObject { ["id"] = "gateway-edge", ["owner"] = "kolapata-pay", ["edge_path"] = "gateway-edge" },
                    new JsonObject { ["id"] = "payments-api", ["owner"] = "kolapata-pay", ["edge_path"] = "gateway-edge" },
                    new JsonObject { ["id"] = "ledger-service", ["owner"] = "kolapata-pay", ["edge_path"] = "gateway-edge" }),
            },
            ["request_observations"] = new JsonObject
            {
                ["columns"] = columns,
                ["rows"] = rows,
            },
            ["metric_series"] = metricSeries,
            ["log_lines"] = logLines,
            ["trace_spans"] = traceSpans,
            ["config_revisions"] = configRevisions,
        };

        var dir = Path.GetDirectoryName(path);
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        var tmp = path + ".tmp";
        var options = new JsonSerializerOptions
        {
            WriteIndented = true,
            TypeInfoResolver = new System.Text.Json.Serialization.Metadata.DefaultJsonTypeInfoResolver(),
        };
        File.WriteAllText(tmp, doc.ToJsonString(options));
        File.Move(tmp, path, overwrite: true);
    }

    private static void Prune<T>(List<(DateTimeOffset At, T Item)> buffer)
    {
        var cutoff = DateTimeOffset.UtcNow - SnapshotWindow;
        buffer.RemoveAll(e => e.At < cutoff);
    }

    private void Append<T>(string file, T value)
    {
        lock (_lock)
            File.AppendAllText(Path.Combine(KolapataPaths.EmittedDir, file), JsonSerializer.Serialize(value, Json) + "\n");
    }
}
