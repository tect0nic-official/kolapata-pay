using KolapataPay.Application.Ports;
using KolapataPay.Domain;

namespace KolapataPay.Application.Payments;

/// <summary>
/// Use case: capture an authorized payment.
/// The ledger write goes through the pool and holds one connection for one
/// simulated ledger round-trip (LEDGER_DELAY_MS, default 800 ms — the slow-DB
/// act that makes the pool fill). When no slot frees within the pool wait
/// timeout (1000 ms) the payment is marked FAILED with LEDGER_TIMEOUT and the
/// API returns HTTP 503, never a hidden error.
/// </summary>
public sealed class CapturePaymentUseCase
{
    private static readonly TimeSpan LedgerWaitTimeout = TimeSpan.FromMilliseconds(1000);

    private readonly IPaymentRepository _payments;
    private readonly IAccountRepository _accounts;
    private readonly ILedgerRepository _ledger;
    private readonly ILedgerPool _pool;
    private readonly IConfigStore _config;
    private readonly IEventPublisher _events;

    public CapturePaymentUseCase(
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
        if (payment.Status != PaymentStatus.AUTHORIZED)
            throw new InvalidOperationException($"Cannot capture a payment in {payment.Status}.");

        // Existence check only: the balance is enforced atomically by TryDebitAsync below.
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
            payment.Fail("LEDGER_TIMEOUT");
            await _payments.UpdateAsync(payment, ct);
            await _events.PublishAsync("payment.failed", new { payment.Id, Reason = "LEDGER_TIMEOUT" }, ct);
            throw new LedgerTimeoutException("Ledger connection pool exhausted: pool timeout waiting for connection.");
        }

        using (slot)
        {
            // Simulate the ledger round-trip while holding a pool connection.
            await Task.Delay(TimeSpan.FromMilliseconds(_config.LedgerDelayMs), ct);

            // Double-entry: debit the payer, credit the payee.
            var entries = new[]
            {
                new LedgerEntry(payment.Id, payment.AccountId, EntrySide.Debit, payment.Amount, payment.Currency),
                new LedgerEntry(payment.Id, payment.PayeeAccountId, EntrySide.Credit, payment.Amount, payment.Currency),
            };
            DomainRules.RequireBalanced(entries);

            // Atomic debit: the read-modify-write must not lose concurrent debits.
            // (The balance pre-check already ran in CreatePaymentUseCase; this is the enforcement.)
            if (!await _accounts.TryDebitAsync(payment.AccountId, payment.Amount, ct))
            {
                payment.Fail("INSUFFICIENT_BALANCE");
                await _payments.UpdateAsync(payment, ct);
                throw new InsufficientBalanceException(
                    $"Account balance is less than {payment.Amount} {payment.Currency}.");
            }

            await _ledger.AddRangeAsync(entries, ct);

            payment.Capture();
            await _payments.UpdateAsync(payment, ct);
            await _events.PublishAsync("payment.captured", new { payment.Id, payment.Amount }, ct);
            return PaymentDto.From(payment);
        }
    }
}
