namespace KolapataPay.Application.Ports;

/// <summary>Domain events (payment.created, payment.captured, payment.failed, payment.refunded).</summary>
public interface IEventPublisher
{
    Task PublishAsync(string eventType, object payload, CancellationToken ct = default);
}
