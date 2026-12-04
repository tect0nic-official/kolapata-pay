using System.Text.Json;
using KolapataPay.Application.Ports;

namespace KolapataPay.Infrastructure.Events;

/// <summary>Domain events are written as structured log lines through the emitter, so the commander sees them as evidence.</summary>
public sealed class EventPublisher : IEventPublisher
{
    private readonly IEmitter _emitter;

    public EventPublisher(IEmitter emitter) => _emitter = emitter;

    public Task PublishAsync(string eventType, object payload, CancellationToken ct = default)
    {
        var now = DateTimeOffset.UtcNow;
        _emitter.EmitLog(new KolapataPay.Application.Emitter.LogLine(
            Id: $"LOG-{now:yyyyMMddHHmmssfff}",
            Timestamp: now.ToString("o"),
            Service: "payments-api",
            Level: "info",
            Message: $"{eventType}: {JsonSerializer.Serialize(payload)}",
            TraceId: null,
            ResponseFlags: null,
            UpstreamCluster: null));
        return Task.CompletedTask;
    }
}
