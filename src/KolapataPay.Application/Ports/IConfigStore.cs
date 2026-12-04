using KolapataPay.Application.Emitter;

namespace KolapataPay.Application.Ports;

/// <summary>
/// Runtime-changeable configuration. PoolMaxConnections is the demo switch: 200 normal, 20 broken.
/// LedgerDelayMs is the artificial ledger round-trip (default 500 ms, from config/env) that makes the pool fill.
/// </summary>
public interface IConfigStore
{
    int PoolMaxConnections { get; }
    int LedgerDelayMs { get; }
    Task<ConfigRevision> SetPoolMaxConnectionsAsync(int value, string author, CancellationToken ct = default);
}
