namespace KolapataPay.Application.Payments;

/// <summary>The ledger pool ran out. The API maps this to HTTP 503 with code LEDGER_TIMEOUT — a 503 is never hidden.</summary>
public sealed class LedgerTimeoutException : Exception
{
    public LedgerTimeoutException(string message) : base(message) { }
}

public sealed class PaymentNotFoundException : Exception
{
    public PaymentNotFoundException(Guid id) : base($"Payment {id} was not found.") { }
}

public sealed class InsufficientBalanceException : Exception
{
    public InsufficientBalanceException(string message) : base(message) { }
}

/// <summary>A request that breaks the contract (missing Idempotency-Key header, unknown account, bad field). The API maps this to HTTP 422 with code VALIDATION_ERROR.</summary>
public sealed class ValidationException : Exception
{
    public ValidationException(string message) : base(message) { }
}
