namespace KolapataPay.Domain;

public enum EntrySide
{
    Debit,
    Credit
}

/// <summary>One side of a double-entry ledger posting. Every payment writes exactly two entries (one Debit, one Credit) that must balance.</summary>
public sealed class LedgerEntry
{
    public Guid Id { get; private set; }
    public Guid PaymentId { get; private set; }
    public Guid AccountId { get; private set; }
    public EntrySide Side { get; private set; }
    public decimal Amount { get; private set; }
    public string Currency { get; private set; } = "BDT";
    public DateTime CreatedAt { get; private set; }

    private LedgerEntry() { } // EF Core

    public LedgerEntry(Guid paymentId, Guid accountId, EntrySide side, decimal amount, string currency)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Ledger amount must be greater than zero.");
        Id = Guid.NewGuid();
        PaymentId = paymentId;
        AccountId = accountId;
        Side = side;
        Amount = amount;
        Currency = currency;
        CreatedAt = DateTime.UtcNow;
    }
}
