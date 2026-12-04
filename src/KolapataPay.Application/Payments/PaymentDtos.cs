using KolapataPay.Domain;

namespace KolapataPay.Application.Payments;

public sealed record PaymentDto(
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
    DateTime CreatedAt)
{
    public static PaymentDto From(Payment p) => new(
        p.Id, p.IdempotencyKey, p.Amount, p.Currency, p.Status.ToString(),
        p.Psp, p.FailureCode,
        AccountAliases.ToAlias(p.AccountId), AccountAliases.ToAlias(p.PayeeAccountId),
        p.Refunded, p.CreatedAt);
}

/// <summary>Result of creating a payment. Created=false means the idempotency key was already seen: the original payment is returned, nothing is charged twice.</summary>
public sealed record CreatePaymentOutcome(PaymentDto Payment, bool Created);

/// <summary>Result of listing payments, newest first.</summary>
public sealed record ListPaymentsResult(IReadOnlyList<PaymentDto> Payments, int Total);
