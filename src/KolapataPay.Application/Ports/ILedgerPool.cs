namespace KolapataPay.Application.Ports;

/// <summary>
/// The ledger connection pool. Size is runtime-changeable (see IConfigStore).
/// Acquire fails fast with TimeoutException when the pool is exhausted — never waits forever.
/// </summary>
public interface ILedgerPool
{
    int MaxConnections { get; }
    int InUse { get; }
    void Resize(int maxConnections);
    Task<IDisposable> AcquireAsync(TimeSpan timeout, CancellationToken ct = default);
}
