using KolapataPay.Application.Ports;
using KolapataPay.Domain;

namespace KolapataPay.Application.Payments;

/// <summary>
/// Use case: create + charge a payment in one step.
/// Flow: idempotency check -&gt; balance check -&gt; PSP authorize -&gt; capture (ledger, through the pool).
/// Account ids arrive as wire aliases ("acc-rahim" / "acc-shop", or Guid strings).
/// </summary>
public sealed class CreatePaymentUseCase
{
    private readonly IPaymentRepository _payments;
    private readonly IAccountRepository _accounts;
    private readonly IPspGateway _psp;
    private readonly CapturePaymentUseCase _capture;
    private readonly IEventPublisher _events;

    public CreatePaymentUseCase(
        IPaymentRepository payments,
        IAccountRepository accounts,
        IPspGateway psp,
        CapturePaymentUseCase capture,
        IEventPublisher events)
    {
        _payments = payments;
        _accounts = accounts;
        _psp = psp;
        _capture = capture;
        _events = events;
    }

    public async Task<CreatePaymentOutcome> ExecuteAsync(
        string payerAccount, string payeeAccount, decimal amount, string currency, string idempotencyKey,
        CancellationToken ct = default)
    {
        var payerId = AccountAliases.FromAlias(payerAccount)
            ?? throw new ValidationException($"Unknown payer_account '{payerAccount}'.");
        var payeeId = AccountAliases.FromAlias(payeeAccount)
            ?? throw new ValidationException($"Unknown payee_account '{payeeAccount}'.");

        // Idempotent replay: the same key always returns the same payment, never charges twice.
        var existing = await _payments.GetByIdempotencyKeyAsync(idempotencyKey, ct);
        if (existing is not null)
            return new CreatePaymentOutcome(PaymentDto.From(existing), Created: false);

        var account = await _accounts.GetByIdAsync(payerId, ct)
            ?? throw new ValidationException($"payer_account '{payerAccount}' does not exist.");
        _ = await _accounts.GetByIdAsync(payeeId, ct)
            ?? throw new ValidationException($"payee_account '{payeeAccount}' does not exist.");

        if (account.Balance < amount)
            throw new InsufficientBalanceException(
                $"Account balance {account.Balance} {account.Currency} is less than {amount} {currency}.");

        var payment = new Payment(payerId, payeeId, idempotencyKey, amount, currency);
        await _payments.AddAsync(payment, ct);

        var auth = await _psp.AuthorizeAsync(amount, currency, ct);
        if (!auth.Approved)
        {
            payment.Fail(auth.Reason ?? "PSP_DECLINED");
            await _payments.UpdateAsync(payment, ct);
            await _events.PublishAsync("payment.failed", new { payment.Id, Reason = payment.FailureCode }, ct);
            return new CreatePaymentOutcome(PaymentDto.From(payment), Created: true);
        }

        payment.Authorize(auth.Provider);
        await _payments.UpdateAsync(payment, ct);

        // Capture immediately (single-step checkout). The ledger pool is the
        // contention point: when it is exhausted this throws LedgerTimeoutException.
        var captured = await _capture.ExecuteAsync(payment.Id, ct);
        await _events.PublishAsync("payment.created", new { payment.Id, payment.Amount, payment.Currency }, ct);
        return new CreatePaymentOutcome(captured, Created: true);
    }
}
