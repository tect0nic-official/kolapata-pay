using System.Text.Json;
using KolapataPay.Application.Emitter;
using KolapataPay.Application.Ports;
using Microsoft.Extensions.Configuration;

namespace KolapataPay.Infrastructure.Config;

/// <summary>
/// Runtime-changeable config, persisted to data/config.json so a restart keeps the last value.
/// Setting PoolMaxConnections resizes the pool immediately and emits a config Revision
/// (object ledger-service, field trafficPolicy.connectionPool.tcp.maxConnections) —
/// the exact change the commander attributes the incident to.
/// </summary>
public sealed class InMemoryConfigStore : IConfigStore
{
    private readonly ILedgerPool _pool;
    private readonly IEmitter _emitter;
    private readonly string _filePath;
    private readonly object _lock = new();
    private int _poolMaxConnections;

    public InMemoryConfigStore(ILedgerPool pool, IEmitter emitter, IConfiguration configuration)
    {
        _pool = pool;
        _emitter = emitter;
        _filePath = Path.Combine(KolapataPaths.DataDir, "config.json");
        _poolMaxConnections = int.TryParse(configuration.GetSection("KolapataPay")["PoolMaxConnections"], out var configured) ? configured : 200;
        // Artificial ledger round-trip (default 800 ms, config/env: KolapataPay__LedgerDelayMs).
        // It is what makes the pool fill during a burst. Rehearsal (4 Dec 2026):
        // 500 ms gave ZERO 503s (queue drains at 40/s, wait stays under the
        // 1000 ms timeout), so per Unified Contract section 4 the default is
        // 800 ms — the 200-burst then shows ~20% 503s. Lower it only if a
        // rehearsal shows the spike is too big; never raise the concurrency.
        LedgerDelayMs = int.TryParse(configuration.GetSection("KolapataPay")["LedgerDelayMs"], out var delay) && delay >= 0
            ? delay
            : 800;
        try
        {
            if (File.Exists(_filePath))
            {
                using var doc = JsonDocument.Parse(File.ReadAllText(_filePath));
                if (doc.RootElement.TryGetProperty("poolMaxConnections", out var v) && v.TryGetInt32(out var saved))
                    _poolMaxConnections = saved;
            }
        }
        catch
        {
            // Corrupt config file: keep the default. Never fail startup over config.
        }
        _pool.Resize(_poolMaxConnections);
    }

    public int PoolMaxConnections { get { lock (_lock) return _poolMaxConnections; } }

    public int LedgerDelayMs { get; }

    public Task<ConfigRevision> SetPoolMaxConnectionsAsync(int value, string author, CancellationToken ct = default)
    {
        if (value < 1 || value > 1000)
            throw new ArgumentOutOfRangeException(nameof(value), "PoolMaxConnections must be between 1 and 1000.");

        ConfigRevision revision;
        lock (_lock)
        {
            var previous = _poolMaxConnections;
            _poolMaxConnections = value;
            _pool.Resize(value);
            Directory.CreateDirectory(KolapataPaths.DataDir);
            File.WriteAllText(_filePath, JsonSerializer.Serialize(new { poolMaxConnections = value }));

            var now = DateTimeOffset.UtcNow;
            revision = new ConfigRevision(
                Id: $"REV-{now:yyyyMMddHHmmss}-{value}",
                Repository: "kolapata-pay",
                Path: "config/ledger-pool.yaml",
                ObjectKind: "DestinationRule",
                ObjectName: "ledger-service",
                Field: "trafficPolicy.connectionPool.tcp.maxConnections",
                PreviousValue: previous.ToString(),
                CurrentValue: value.ToString(),
                CommitSha: $"config-{now:yyyyMMddHHmmss}",
                Author: author,
                CommittedAt: now.ToString("o"),
                Message: value < previous ? "hotfix: cap ledger upstream connections" : "restore ledger upstream connections",
                IsEmergency: false,
                MergedAt: now.ToString("o"),
                SyncedAt: now.ToString("o"),
                Source: "gitops",
                MergedBy: author,
                Verb: "update",
                Unsigned: false);
        }
        _emitter.EmitRevision(revision);
        return Task.FromResult(revision);
    }
}
