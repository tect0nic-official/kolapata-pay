namespace KolapataPay.Application.Ports;

/// <summary>Mock payment provider (PayA / PayB). The real PSP is an adapter behind this port.</summary>
public sealed record PspAuthorization(string Provider, bool Approved, string? Reason);

public interface IPspGateway
{
    Task<PspAuthorization> AuthorizeAsync(decimal amount, string currency, CancellationToken ct = default);
}
