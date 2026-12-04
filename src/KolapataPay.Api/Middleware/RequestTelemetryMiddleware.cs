using System.Diagnostics;
using KolapataPay.Application.Emitter;
using KolapataPay.Application.Ports;

namespace KolapataPay.Api.Middleware;

/// <summary>
/// Per-request telemetry: assigns a trace id (X-Trace-Id), times the request,
/// and emits the commander's shapes — one request_observations row + one
/// envoy_cluster_upstream_rq_total metric per request.
/// Only /payments traffic is emitted: health/metrics/admin calls are not
/// payment traffic and must not dilute the edge error rate.
/// A 503 from pool exhaustion also emits an overflow metric and TWO log lines:
/// "pool timeout waiting for connection" and, exactly, "reset reason:
/// overflow" — both with response_flags UO (Unified Contract, decision 10:
/// overflow = UO). The ERROR trace span keeps response_flags UF for the
/// timeout itself (http 504, error.type timeout).
/// </summary>
public sealed class RequestTelemetryMiddleware
{
    private const string LedgerCluster = "outbound|8080||ledger-service.payments.svc.cluster.local";

    private readonly RequestDelegate _next;
    private readonly IEmitter _emitter;

    public RequestTelemetryMiddleware(RequestDelegate next, IEmitter emitter)
    {
        _next = next;
        _emitter = emitter;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var traceId = Activity.Current?.TraceId.ToString() ?? Guid.NewGuid().ToString("N");
        context.TraceIdentifier = traceId;
        context.Response.Headers["X-Trace-Id"] = traceId;

        var sw = Stopwatch.StartNew();
        var start = DateTimeOffset.UtcNow;
        try
        {
            await _next(context);
        }
        finally
        {
            sw.Stop();
            // The client already left: there is no edge observation to record.
            // Non-payment routes are not payment traffic: skip them too.
            if (!context.RequestAborted.IsCancellationRequested
                && context.Request.Path.StartsWithSegments("/payments"))
                Emit(context, traceId, start, sw);
        }
    }

    private void Emit(HttpContext context, string traceId, DateTimeOffset start, Stopwatch sw)
    {
        var status = context.Response.StatusCode;
        var outcome = status >= 500 ? "error" : "success";
        var route = RouteName(context.Request.Method, context.Request.Path);
        var now = DateTimeOffset.UtcNow;
        var windowStart = start.ToString("o");
        var windowEnd = now.ToString("o");

        _emitter.EmitObservation(new RequestObservation(
            Timestamp: start.ToUnixTimeSeconds(),
            Route: route,
            Service: "payments-api",
            Outcome: outcome,
            AttemptNumber: 1,
            IsCanary: false,
            MeshRejected: false,
            LatencyMs: sw.ElapsedMilliseconds));

        _emitter.EmitMetric(new MetricPoint(
            Id: $"MET-{now:yyyyMMddHHmmssfff}",
            Name: "envoy_cluster_upstream_rq_total",
            Labels: new Dictionary<string, string> { ["cluster_name"] = LedgerCluster },
            WindowStart: windowStart,
            WindowEnd: windowEnd,
            Value: _emitter.TotalRequests));

        if (status == StatusCodes.Status503ServiceUnavailable)
        {
            var stamp = $"{now:yyyyMMddHHmmssfff}";
            _emitter.EmitMetric(new MetricPoint(
                Id: $"MET-{stamp}-ovf",
                Name: "envoy_cluster_upstream_cx_overflow",
                Labels: new Dictionary<string, string> { ["cluster_name"] = LedgerCluster },
                WindowStart: windowStart,
                WindowEnd: windowEnd,
                Value: _emitter.TotalErrors));
            // Pool overflow: the log body must read exactly "reset reason: overflow"
            // — the commander's replay maps that body to response_flags UO.
            _emitter.EmitLog(new LogLine(
                Id: $"LOG-{stamp}",
                Timestamp: now.ToString("o"),
                Service: "ledger-service",
                Level: "error",
                Message: "pool timeout waiting for connection",
                TraceId: traceId,
                ResponseFlags: "UO",
                UpstreamCluster: LedgerCluster));
            _emitter.EmitLog(new LogLine(
                Id: $"LOG-{stamp}-ovf",
                Timestamp: now.ToString("o"),
                Service: "ledger-service",
                Level: "error",
                Message: "reset reason: overflow",
                TraceId: traceId,
                ResponseFlags: "UO",
                UpstreamCluster: LedgerCluster));
            // The span still describes the timeout itself: UF, 504.
            _emitter.EmitSpan(new TraceSpan(
                Id: $"SPAN-{stamp}",
                TraceId: $"TRACE-{traceId[..16]}",
                SpanId: $"span-{traceId[..8]}",
                ParentSpanId: null,
                Service: "ledger-service",
                SpanKind: "SERVER",
                StatusCode: "ERROR",
                Attributes: new Dictionary<string, object?>
                {
                    ["http.status_code"] = 504,
                    ["error.type"] = "timeout",
                    ["response_flags"] = "UF",
                }));
        }
    }

    private static string RouteName(string method, PathString path)
    {
        var p = path.Value ?? "";
        if (p.EndsWith("/refund", StringComparison.OrdinalIgnoreCase)) return "refund";
        if (p.StartsWith("/payments", StringComparison.OrdinalIgnoreCase))
            return HttpMethods.IsGet(method) ? "status" : "charge";
        return p.Trim('/').Replace('/', '_');
    }
}
