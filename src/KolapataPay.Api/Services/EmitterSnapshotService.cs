using KolapataPay.Application.Ports;
using KolapataPay.Infrastructure;

namespace KolapataPay.Api.Services;

/// <summary>
/// Rewrites fixtures/scenario-Kolapata.compact.json every 5 seconds from the
/// emitter's rolling buffer, so the commander run is one click
/// (POST /scenarios/{id}/run with the file) and there is no dead time on stage.
/// The file path is logged once at startup so the demo operator can find it.
/// </summary>
public sealed class EmitterSnapshotService : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromSeconds(5);

    private readonly IEmitter _emitter;
    private readonly ILogger<EmitterSnapshotService> _logger;
    private bool _loggedPath;

    public EmitterSnapshotService(IEmitter emitter, ILogger<EmitterSnapshotService> logger)
    {
        _emitter = emitter;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                _emitter.WriteCompactSnapshot(KolapataPaths.CompactFixturePath);
                if (!_loggedPath)
                {
                    _loggedPath = true;
                    _logger.LogInformation("Commander fixture auto-write on: {Path} (every 5s)",
                        KolapataPaths.CompactFixturePath);
                }
            }
            catch (Exception ex)
            {
                // A failed snapshot must never kill the API: log and retry next tick.
                _logger.LogWarning(ex, "Compact fixture write failed; retrying in 5s");
            }

            try
            {
                await Task.Delay(Interval, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }
}
