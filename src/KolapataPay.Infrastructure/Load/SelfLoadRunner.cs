using System.Diagnostics;
using System.Net;
using System.Text;
using System.Text.Json;
using KolapataPay.Application.Ports;
using Microsoft.Extensions.Configuration;

namespace KolapataPay.Infrastructure.Load;

/// <summary>
/// Fires a concurrent burst of POST /payments against this API itself, over
/// real HTTP — so every burst request goes through the full pipeline
/// (middleware telemetry, pool, emitter) exactly like a frontend request.
/// A browser cannot do this: it opens only ~6 connections per host.
/// One long-lived shared HttpClient (single base address, short-lived process).
/// </summary>
public sealed class SelfLoadRunner : ILoadRunner
{
    private static readonly HttpClient Http = new(new SocketsHttpHandler
    {
        // No connection cap: the burst needs all 50 workers in flight at once.
        MaxConnectionsPerServer = int.MaxValue,
    });

    private readonly string _baseUrl;

    public SelfLoadRunner(IConfiguration configuration)
    {
        _baseUrl = (configuration.GetSection("KolapataPay")["PublicBaseUrl"] ?? "http://localhost:8090").TrimEnd('/');
    }

    public async Task<LoadResult> RunAsync(int count, decimal amount, int concurrency, CancellationToken ct = default)
    {
        if (count < 1 || count > 1000)
            throw new ArgumentOutOfRangeException(nameof(count), "count must be between 1 and 1000.");
        if (amount <= 0)
            throw new ArgumentOutOfRangeException(nameof(amount), "amount must be greater than zero.");
        if (concurrency < 1 || concurrency > 200)
            throw new ArgumentOutOfRangeException(nameof(concurrency), "concurrency must be between 1 and 200.");

        var runId = Guid.NewGuid().ToString("N")[..8];
        var counts = new Dictionary<string, int>();
        var gate = new SemaphoreSlim(concurrency);
        var sw = Stopwatch.StartNew();

        async Task One(int i)
        {
            await gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var body = JsonSerializer.Serialize(new
                {
                    amount,
                    currency = "BDT",
                    payer_account = "acc-rahim",
                    payee_account = "acc-shop",
                });
                using var req = new HttpRequestMessage(HttpMethod.Post, _baseUrl + "/payments")
                {
                    Content = new StringContent(body, Encoding.UTF8, "application/json"),
                };
                req.Headers.Add("Idempotency-Key", $"load-{runId}-{i}");
                using var res = await Http.SendAsync(req, ct).ConfigureAwait(false);
                var key = ((int)res.StatusCode).ToString();
                lock (counts) counts[key] = counts.TryGetValue(key, out var n) ? n + 1 : 1;
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
            {
                lock (counts) counts["ERR"] = counts.TryGetValue("ERR", out var n) ? n + 1 : 1;
            }
            finally
            {
                gate.Release();
            }
        }

        await Task.WhenAll(Enumerable.Range(1, count).Select(One)).ConfigureAwait(false);
        sw.Stop();
        var completed = counts.Values.Sum();
        return new LoadResult(count, completed, counts, sw.ElapsedMilliseconds);
    }
}
