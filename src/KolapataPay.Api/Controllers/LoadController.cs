using KolapataPay.Api.Models;
using KolapataPay.Application.Ports;
using Microsoft.AspNetCore.Mvc;

namespace KolapataPay.Api.Controllers;

/// <summary>
/// Demo load trigger (Unified Contract, section 4): the UI button calls this
/// endpoint; the burst is fired from the BACKEND, never from the browser
/// (a browser opens only ~6 connections per host, so it can never saturate
/// the pool). Defaults: 200 requests, 50 concurrent workers, ৳10 each.
/// </summary>
[ApiController]
[Route("admin/load")]
public sealed class LoadController : ControllerBase
{
    private readonly ILoadRunner _load;

    public LoadController(ILoadRunner load) => _load = load;

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] LoadRequest req, CancellationToken ct)
    {
        var count = req.Count <= 0 ? 200 : req.Count;
        var amount = req.Amount <= 0 ? 10m : req.Amount;
        var concurrency = req.Concurrency <= 0 ? 50 : req.Concurrency;
        var result = await _load.RunAsync(count, amount, concurrency, ct);
        return Ok(result);
    }
}
