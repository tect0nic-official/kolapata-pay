using KolapataPay.Domain;

namespace KolapataPay.Application.Ports;

public interface IPaymentRepository
{
    Task<Payment?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Payment?> GetByIdempotencyKeyAsync(string key, CancellationToken ct = default);
    Task AddAsync(Payment payment, CancellationToken ct = default);
    Task UpdateAsync(Payment payment, CancellationToken ct = default);

    /// <summary>Newest first. status filters by the PaymentStatus name (e.g. "CAPTURED"); null/empty = all. An unknown status matches nothing.</summary>
    Task<IReadOnlyList<Payment>> ListAsync(int limit, string? status, CancellationToken ct = default);

    /// <summary>How many payments match the status filter (null/empty = all).</summary>
    Task<int> CountAsync(string? status, CancellationToken ct = default);
}

public interface ILedgerRepository
{
    Task AddRangeAsync(IEnumerable<LedgerEntry> entries, CancellationToken ct = default);
    Task<IReadOnlyList<LedgerEntry>> ListByPaymentIdAsync(Guid paymentId, CancellationToken ct = default);
}

public interface IAccountRepository
{
    Task<Account?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(Account account, CancellationToken ct = default);
    Task UpdateAsync(Account account, CancellationToken ct = default);

    /// <summary>Atomic debit: balance -= amount only if balance &gt;= amount. Returns false when funds are insufficient. Safe under concurrency.</summary>
    Task<bool> TryDebitAsync(Guid accountId, decimal amount, CancellationToken ct = default);

    /// <summary>Atomic credit: balance += amount.</summary>
    Task CreditAsync(Guid accountId, decimal amount, CancellationToken ct = default);
}
