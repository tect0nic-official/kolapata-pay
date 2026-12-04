using KolapataPay.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace KolapataPay.Api.Controllers;

/// <summary>
/// "Send to AI" button: POST the latest emitted compact fixture to the
/// commander's ingestion endpoint (POST /scenarios/Kolapata/run) so the AI
/// opens an incident from live Kolapata traffic and tells the engineer the fix.
/// No request body. Success: 200 with what the commander answered.
/// Fixture missing: 404 FIXTURE_NOT_FOUND. Commander down or rejecting: 502.
/// Same error envelope as everywhere else: { "error": { "code", "message", "trace_id" } }.
/// </summary>
[ApiController]
[Route("admin/send-to-ai")]
public sealed class SendToAiController : ControllerBase
{
    private readonly CommanderForwarder _forwarder;

    public SendToAiController(CommanderForwarder forwarder) => _forwarder = forwarder;

    [HttpPost]
    public async Task<IActionResult> Post(CancellationToken ct)
    {
        CommanderForwarder.ForwardResult? result;
        try
        {
            result = await _forwarder.TryForwardAsync(ct);
        }
        catch (HttpRequestException ex)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                error = new
                {
                    code = "COMMANDER_UNREACHABLE",
                    message = $"Commander did not answer at {_forwarder.CommanderUrl}: {ex.Message}",
                    trace_id = HttpContext.TraceIdentifier
                }
            });
        }
        catch (TaskCanceledException ex) when (!ct.IsCancellationRequested)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                error = new
                {
                    code = "COMMANDER_TIMEOUT",
                    message = $"Commander did not answer at {_forwarder.CommanderUrl} within 30s: {ex.Message}",
                    trace_id = HttpContext.TraceIdentifier
                }
            });
        }

        if (result is null)
        {
            return NotFound(new
            {
                error = new
                {
                    code = "FIXTURE_NOT_FOUND",
                    message = "No emitted fixture yet at fixtures/scenario-Kolapata.compact.json — the emitter writes it every 5s after startup; retry in a few seconds.",
                    trace_id = HttpContext.TraceIdentifier
                }
            });
        }

        if (result.CommanderStatus is < 200 or >= 300)
        {
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                error = new
                {
                    code = "COMMANDER_REJECTED",
                    message = $"Commander answered HTTP {result.CommanderStatus} at {result.CommanderUrl}.",
                    trace_id = HttpContext.TraceIdentifier
                },
                commander_status = result.CommanderStatus,
                commander_url = result.CommanderUrl,
                commander_body = Truncate(result.CommanderBody)
            });
        }

        return Ok(new
        {
            sent = true,
            commander_status = result.CommanderStatus,
            commander_url = result.CommanderUrl,
            fixture_bytes = result.FixtureBytes,
            commander_body = Truncate(result.CommanderBody)
        });
    }

    private static string Truncate(string body) => body.Length <= 2000 ? body : body[..2000];
}
