using KolapataPay.Application.Emitter;

namespace KolapataPay.Application.Ports;

/// <summary>Writes the commander's 5 data shapes to disk (JSON lines under data/emitted/) and keeps a rolling 5-minute snapshot for the one-click commander run. The bridge between Kolapata Pay and the AI system.</summary>
public interface IEmitter
{
    void EmitObservation(RequestObservation observation);
    void EmitMetric(MetricPoint metric);
    void EmitLog(LogLine log);
    void EmitSpan(TraceSpan span);
    void EmitRevision(ConfigRevision revision);
    long TotalRequests { get; }
    long TotalErrors { get; }

    /// <summary>Total latency of all emitted observations, in milliseconds (for avg_latency_ms).</summary>
    long TotalLatencyMs { get; }

    /// <summary>When the process started (start of the metrics window).</summary>
    DateTimeOffset StartedAt { get; }

    /// <summary>
    /// Writes fixtures/scenario-Kolapata.compact.json: the 5 shapes in one
    /// file, observations/metrics/logs/spans from the last 5 minutes, all
    /// config revisions ever emitted (the commander needs the revision to
    /// attribute, even if the flip happened more than 5 minutes ago).
    /// The write is atomic (temp file + move).
    /// </summary>
    void WriteCompactSnapshot(string path);
}
