using KolapataPay.Application.Ports;

namespace KolapataPay.Infrastructure.Psp;

/// <summary>Mock PSP. Alternates PayA / PayB so the demo shows two providers; approves everything except absurd amounts.</summary>
public sealed class MockPspGateway : IPspGateway
{
    private int _calls;

    public async Task<PspAuthorization> AuthorizeAsync(decimal amount, string currency, CancellationToken ct = default)
    {
        await Task.Delay(20, ct);
        if (amount > 1_000_000m)
            return new PspAuthorization("MockPsp", Approved: false, Reason: "AMOUNT_LIMIT");
        var n = Interlocked.Increment(ref _calls);
        var provider = n % 2 == 0 ? "PayB" : "PayA";
        return new PspAuthorization(provider, Approved: true, Reason: null);
    }
}
