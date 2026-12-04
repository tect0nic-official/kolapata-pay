using KolapataPay.Infrastructure;
using System.Text;

namespace KolapataPay.Api.Services;

/// <summary>
/// "Send to AI": reads the latest emitted compact fixture and POSTs it to the
/// commander's ingestion endpoint (POST /scenarios/Kolapata/run) so the AI
/// opens an incident from live Kolapata traffic and tells the engineer the fix.
/// The commander base URL comes from env COMMANDER_BASE_URL, else
/// KolapataPay:CommanderBaseUrl in appsettings, else the live VPS default.
/// No secrets: the fixture contains only demo traffic.
/// The fixture file is safe to read concurrently: the emitter writes it via a
/// .tmp file + atomic move, so a read always sees one complete version.
/// </summary>
public sealed class CommanderForwarder
{
    public sealed record ForwardResult(int CommanderStatus, string CommanderUrl, long FixtureBytes, string CommanderBody);

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<CommanderForwarder> _logger;

    public CommanderForwarder(IHttpClientFactory httpClientFactory, IConfiguration configuration, ILogger<CommanderForwarder> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        CommanderBaseUrl = (Environment.GetEnvironmentVariable("COMMANDER_BASE_URL")
            ?? configuration.GetSection("KolapataPay")["CommanderBaseUrl"]
            ?? "http://160.25.5.64:8080").TrimEnd('/');
    }

    public string CommanderBaseUrl { get; }

    public string CommanderUrl => $"{CommanderBaseUrl}/scenarios/Kolapata/run";

    public string FixturePath => KolapataPaths.CompactFixturePath;

    /// <summary>
    /// Returns null when no fixture file exists yet (the emitter writes it
    /// every 5s after startup). Throws HttpRequestException when the commander
    /// is unreachable and TaskCanceledException on timeout.
    /// </summary>
    public async Task<ForwardResult?> TryForwardAsync(CancellationToken ct)
    {
        if (!File.Exists(FixturePath))
            return null;

        var fixtureJson = await File.ReadAllTextAsync(FixturePath, ct);
        var client = _httpClientFactory.CreateClient("commander");
        using var content = new StringContent(fixtureJson, Encoding.UTF8, "application/json");
        using var response = await client.PostAsync(CommanderUrl, content, ct);
        var body = await response.Content.ReadAsStringAsync(ct);
        _logger.LogInformation("Send to AI: fixture {Bytes} bytes -> {Url} -> {Status}",
            fixtureJson.Length, CommanderUrl, (int)response.StatusCode);
        return new ForwardResult((int)response.StatusCode, CommanderUrl, fixtureJson.Length, body);
    }
}
