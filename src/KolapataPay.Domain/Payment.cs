namespace KolapataPay.Domain;

/// <summary>A single customer payment. The idempotency key makes retries safe: the same key always returns the same payment.</summary>
public sealed class Payment
{
    public Guid Id { get; private set; }
    public string IdempotencyKey { get; private set; } = string.Empty;
    public decimal Amount { get; private set; }
    public string Currency { get; private set; } = "BDT";
    public PaymentStatus Status { get; private set; }
    public string? Psp { get; private set; }
    public string? FailureCode { get; private set; }
    public Guid AccountId { get; private set; }
    public Guid PayeeAccountId { get; private set; }
    public bool Refunded { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private Payment() { } // EF Core

    public Payment(Guid accountId, Guid payeeAccountId, string idempotencyKey, decimal amount, string currency)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be greater than zero.");
        if (string.IsNullOrWhiteSpace(idempotencyKey)) throw new ArgumentException("Idempotency key is required.", nameof(idempotencyKey));
        Id = Guid.NewGuid();
        AccountId = accountId;
        PayeeAccountId = payeeAccountId;
        IdempotencyKey = idempotencyKey;
        Amount = amount;
        Currency = currency;
        Status = PaymentStatus.PENDING;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
    }

    public void Authorize(string psp)
    {
        if (Status != PaymentStatus.PENDING) throw new InvalidOperationException($"Cannot authorize a payment in {Status}.");
        Psp = psp;
        Status = PaymentStatus.AUTHORIZED;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Capture()
    {
        if (Status != PaymentStatus.AUTHORIZED) throw new InvalidOperationException($"Cannot capture a payment in {Status}.");
        Status = PaymentStatus.CAPTURED;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Fail(string code)
    {
        if (Status == PaymentStatus.CAPTURED || Status == PaymentStatus.REFUNDED)
            throw new InvalidOperationException("Cannot fail a captured or refunded payment.");
        FailureCode = code;
        Status = PaymentStatus.FAILED;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkRefunded()
    {
        if (Status != PaymentStatus.CAPTURED) throw new InvalidOperationException($"Cannot refund a payment in {Status}.");
        if (Refunded) throw new InvalidOperationException("Payment is already refunded.");
        Refunded = true;
        Status = PaymentStatus.REFUNDED;
        UpdatedAt = DateTime.UtcNow;
    }
}
