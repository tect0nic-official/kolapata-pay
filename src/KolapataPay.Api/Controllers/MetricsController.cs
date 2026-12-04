using KolapataPay.Application.Ports;
using Microsoft.AspNetCore.Mvc;

namespace KolapataPay.Api.Controllers;

/// <summary>
/// Metrics, two doors (Unified Contract, decision 6):
/// - GET /metrics: Prometheus/OpenMetrics text, for the commander/graph.
/// - GET /metrics.json: plain JSON numbers, for the dashboard.
/// Only /payments traffic is counted (health/metrics/admin calls are not
/// payment traffic and must not dilute the error rate).
/// </summary>
[ApiController]
[Route("metrics")]
public sealed class MetricsController : ControllerBase
{
    private readonly IEmitter _emitter;
    private readonly IConfigStore _config;
    private readonly ILedgerPool _pool;

    public MetricsController(IEmitter emitter, IConfigStore config, ILedgerPool pool)
    {
        _emitter = emitter;
        _config = config;
        _pool = pool;
    }

    [HttpGet]
    public ContentResult Get()
    {
        var text =
            "# HELP kolapata_requests_total Total API requests received\n" +
            "# TYPE kolapata_requests_total counter\n" +
            $"kolapata_requests_total {_emitter.TotalRequests}\n" +
            "# HELP kolapata_errors_total Total error responses (5xx)\n" +
            "# TYPE kolapata_errors_total counter\n" +
            $"kolapata_errors_total {_emitter.TotalErrors}\n" +
            "# HELP kolapata_pool_max_connections Ledger pool size\n" +
            "# TYPE kolapata_pool_max_connections gauge\n" +
            $"kolapata_pool_max_connections {_config.PoolMaxConnections}\n" +
            "# HELP kolapata_pool_in_use Ledger pool connections in use\n" +
            "# TYPE kolapata_pool_in_use gauge\n" +
            $"kolapata_pool_in_use {_pool.InUse}\n";
        return Content(text, "text/plain; version=0.0.4");
    }

    [HttpGet("/metrics.json")]
    public IActionResult GetJson()
    {
        var total = _emitter.TotalRequests;
        var errors = _emitter.TotalErrors;
        var success = total - errors;
        var windowSeconds = Math.Max(1, (long)(DateTimeOffset.UtcNow - _emitter.StartedAt).TotalSeconds);
        return Ok(new
        {
            total_requests = total,
            success,
            errors,
            error_rate = total > 0 ? (double)errors / total : 0,
            success_pct = total > 0 ? 100.0 * success / total : 100,
            error_503_pct = total > 0 ? 100.0 * errors / total : 0,
            avg_latency_ms = total > 0 ? (double)_emitter.TotalLatencyMs / total : 0,
            window_seconds = windowSeconds,
        });
    }
}
