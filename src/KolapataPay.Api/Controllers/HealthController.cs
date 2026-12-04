using KolapataPay.Application.Ports;
using Microsoft.AspNetCore.Mvc;

namespace KolapataPay.Api.Controllers;

/// <summary>
/// Health (Unified Contract, decision 5): one answer with a per-service map
/// for the dashboard's three dots. ledger-service is "degraded" while its
/// pool is saturated (all connections in use); the overall status is
/// "degraded" when any service is not "ok".
/// </summary>
[ApiController]
[Route("health")]
public sealed class HealthController : ControllerBase
{
    private readonly ILedgerPool _pool;

    public HealthController(ILedgerPool pool) => _pool = pool;

    [HttpGet]
    public IActionResult Get()
    {
        var ledger = _pool.InUse >= _pool.MaxConnections ? "degraded" : "ok";
        var services = new Dictionary<string, string>
        {
            ["gateway-edge"] = "ok",
            ["payments-api"] = "ok",
            ["ledger-service"] = ledger,
        };
        var status = services.Values.Any(v => v != "ok") ? "degraded" : "ok";
        return Ok(new { status, services });
    }
}
