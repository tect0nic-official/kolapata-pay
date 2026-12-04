namespace KolapataPay.Api.Models;

public sealed record CreatePaymentRequest(decimal Amount, string? Currency, string? PayerAccount, string? PayeeAccount);

public sealed record PaymentResponse(
    Guid Id,
    string IdempotencyKey,
    decimal Amount,
    string Currency,
    string Status,
    string? Psp,
    string? FailureCode,
    string PayerAccount,
    string PayeeAccount,
    bool Refunded,
    DateTime CreatedAt);

public sealed record ConfigUpdateRequest(int LedgerPoolSize, string? Author);

public sealed record LoadRequest(int Count, decimal Amount, int Concurrency);
