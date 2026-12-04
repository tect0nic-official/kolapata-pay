using KolapataPay.Application.Ports;
using KolapataPay.Domain;

namespace KolapataPay.Application.Payments;

/// <summary>
/// Use case: refund a captured payment.
/// A refund is a reverse ledger entry: credit the payer, debit the payee.
/// The payment ends in status REFUNDED.
/// </summary>
public sealed class RefundPaymentUseCase
{
    private static readonly TimeSpan LedgerWaitTimeout = TimeSpan.FromMilliseconds(1000);

    private readonly IPaymentRepository _payments;
    private readonly IAccountRepository _accounts;
    private readonly ILedgerRepository _ledger;
    private readonly ILedgerPool _pool;
    private readonly IConfigStore _config;
    private readonly IEventPublisher _events;

    public RefundPaymentUseCase(
        IPaymentRepository payments,
        IAccountRepository accounts,
        ILedgerRepository ledger,
        ILedgerPool pool,
        IConfigStore config,
        IEventPublisher events)
    {
        _payments = payments;
        _accounts = accounts;
        _ledger = ledger;
        _pool = pool;
        _config = config;
        _events = events;
    }

    public async Task<PaymentDto> ExecuteAsync(Guid paymentId, CancellationToken ct = default)
    {
        var payment = await _payments.GetByIdAsync(paymentId, ct)
            ?? throw new PaymentNotFoundException(paymentId);
        // Existence check only: the credit is applied atomically by CreditAsync below.
        _ = await _accounts.GetByIdAsync(payment.AccountId, ct)
            ?? throw new ValidationException($"payer account {payment.AccountId} was not found.");
        _ = await _accounts.GetByIdAsync(payment.PayeeAccountId, ct)
            ?? throw new ValidationException($"payee account {payment.PayeeAccountId} was not found.");

        IDisposable slot;
        try
        {
            slot = await _pool.AcquireAsync(LedgerWaitTimeout, ct);
        }
        catch (TimeoutException)
        {
            throw new LedgerTimeoutException("Ledger connection pool exhausted: pool timeout waiting for connection.");
        }

        using (slot)
        {
            payment.MarkRefunded(); // throws unless CAPTURED and not already refunded
            await Task.Delay(TimeSpan.FromMilliseconds(_config.LedgerDelayMs), ct);

            var entries = new[]
            {
                new LedgerEntry(payment.Id, payment.AccountId, EntrySide.Credit, payment.Amount, payment.Currency),
                new LedgerEntry(payment.Id, payment.PayeeAccountId, EntrySide.Debit, payment.Amount, payment.Currency),
            };
            DomainRules.RequireBalanced(entries);

            await _accounts.CreditAsync(payment.AccountId, payment.Amount, ct);
            await _ledger.AddRangeAsync(entries, ct);
            await _payments.UpdateAsync(payment, ct);
            await _events.PublishAsync("payment.refunded", new { payment.Id, payment.Amount }, ct);
            return PaymentDto.From(payment);
        }
    }
}
