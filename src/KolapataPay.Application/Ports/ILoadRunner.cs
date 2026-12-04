namespace KolapataPay.Application.Ports;

/// <summary>Result of a backend-driven load burst (POST /admin/load).</summary>
public sealed record LoadResult(
    int Requested,
    int Completed,
    IReadOnlyDictionary<string, int> StatusCounts,
    long ElapsedMs);

/// <summary>
/// Fires a concurrent burst of payments against this API itself, from the
/// backend — the UI button triggers it, never the browser (a browser opens
/// only ~6 connections per host, so it can never saturate the pool).
/// </summary>
public interface ILoadRunner
{
    Task<LoadResult> RunAsync(int count, decimal amount, int concurrency, CancellationToken ct = default);
}
