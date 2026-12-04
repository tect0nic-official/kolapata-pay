using KolapataPay.Application.Ports;
using KolapataPay.Domain;
using KolapataPay.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace KolapataPay.Infrastructure.Persistence;

public sealed class EfPaymentRepository : IPaymentRepository
{
    private readonly KolapataPayDbContext _db;
    public EfPaymentRepository(KolapataPayDbContext db) => _db = db;

    public Task<Payment?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => _db.Payments.FirstOrDefaultAsync(p => p.Id == id, ct);

    public Task<Payment?> GetByIdempotencyKeyAsync(string key, CancellationToken ct = default)
        => _db.Payments.FirstOrDefaultAsync(p => p.IdempotencyKey == key, ct);

    public async Task AddAsync(Payment payment, CancellationToken ct = default)
    {
        _db.Payments.Add(payment);
        await _db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Payment payment, CancellationToken ct = default)
    {
        _db.Payments.Update(payment);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<Payment>> ListAsync(int limit, string? status, CancellationToken ct = default)
    {
        var query = _db.Payments.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<PaymentStatus>(status, ignoreCase: true, out var parsed))
            query = query.Where(p => p.Status == parsed);
        else if (!string.IsNullOrWhiteSpace(status))
            return []; // unknown status matches nothing
        return await query.OrderByDescending(p => p.CreatedAt).Take(limit).ToListAsync(ct);
    }

    public Task<int> CountAsync(string? status, CancellationToken ct = default)
    {
        var query = _db.Payments.AsQueryable();
        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<PaymentStatus>(status, ignoreCase: true, out var parsed))
            query = query.Where(p => p.Status == parsed);
        else if (!string.IsNullOrWhiteSpace(status))
            return Task.FromResult(0);
        return query.CountAsync(ct);
    }
}

public sealed class EfLedgerRepository : ILedgerRepository
{
    private readonly KolapataPayDbContext _db;
    public EfLedgerRepository(KolapataPayDbContext db) => _db = db;

    public async Task AddRangeAsync(IEnumerable<LedgerEntry> entries, CancellationToken ct = default)
    {
        _db.LedgerEntries.AddRange(entries);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<LedgerEntry>> ListByPaymentIdAsync(Guid paymentId, CancellationToken ct = default)
        => await _db.LedgerEntries.Where(e => e.PaymentId == paymentId).ToListAsync(ct);
}

public sealed class EfAccountRepository : IAccountRepository
{
    private readonly KolapataPayDbContext _db;
    public EfAccountRepository(KolapataPayDbContext db) => _db = db;

    public Task<Account?> GetByIdAsync(Guid id, CancellationToken ct = default)
        => _db.Accounts.FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task AddAsync(Account account, CancellationToken ct = default)
    {
        _db.Accounts.Add(account);
        await _db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Account account, CancellationToken ct = default)
    {
        _db.Accounts.Update(account);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<bool> TryDebitAsync(Guid accountId, decimal amount, CancellationToken ct = default)
    {
        // One atomic statement: no read-modify-write, so concurrent payments
        // can never lose each other's debit (the classic lost-update bug).
        var affected = await _db.Database.ExecuteSqlAsync(
            $"UPDATE Accounts SET Balance = Balance - {amount} WHERE Id = {accountId} AND Balance >= {amount}", ct);
        return affected == 1;
    }

    public async Task CreditAsync(Guid accountId, decimal amount, CancellationToken ct = default)
    {
        await _db.Database.ExecuteSqlAsync(
            $"UPDATE Accounts SET Balance = Balance + {amount} WHERE Id = {accountId}", ct);
    }
}
