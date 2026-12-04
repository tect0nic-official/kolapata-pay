using KolapataPay.Api.Models;
using KolapataPay.Application.Ports;
using Microsoft.AspNetCore.Mvc;

namespace KolapataPay.Api.Controllers;

/// <summary>
/// Demo control: flip the ledger pool 200 -&gt; 20 (break it) and back (recover).
/// Contract (Unified Contract, decision 3): the body key is ledger_pool_size.
/// Every flip emits a config Revision the commander can attribute.
/// </summary>
[ApiController]
[Route("admin/config")]
public sealed class AdminController : ControllerBase
{
    private readonly IConfigStore _config;

    public AdminController(IConfigStore config) => _config = config;

    [HttpGet]
    public IActionResult Get() => Ok(new
    {
        ledger_pool_size = _config.PoolMaxConnections,
        pool_max_connections = _config.PoolMaxConnections,
        ledger_delay_ms = _config.LedgerDelayMs,
        field = "trafficPolicy.connectionPool.tcp.maxConnections",
        service = "ledger-service"
    });

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] ConfigUpdateRequest req, CancellationToken ct)
    {
        var revision = await _config.SetPoolMaxConnectionsAsync(req.LedgerPoolSize, req.Author ?? "boss", ct);
        return Ok(revision);
    }
}
