using KolapataPay.Domain;
using Microsoft.EntityFrameworkCore;

namespace KolapataPay.Infrastructure.Persistence;

public sealed class KolapataPayDbContext : DbContext
{
    public KolapataPayDbContext(DbContextOptions<KolapataPayDbContext> options) : base(options) { }

    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<LedgerEntry> LedgerEntries => Set<LedgerEntry>();
    public DbSet<Account> Accounts => Set<Account>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Payment>(b =>
        {
            b.HasKey(p => p.Id);
            b.HasIndex(p => p.IdempotencyKey).IsUnique();
            b.Property(p => p.Amount).HasColumnType("decimal(18,2)");
            b.Property(p => p.Status).HasConversion<string>();
        });
        modelBuilder.Entity<LedgerEntry>(b =>
        {
            b.HasKey(e => e.Id);
            b.Property(e => e.Amount).HasColumnType("decimal(18,2)");
            b.Property(e => e.Side).HasConversion<string>();
        });
        modelBuilder.Entity<Account>(b =>
        {
            b.HasKey(a => a.Id);
            b.Property(a => a.Balance).HasColumnType("decimal(18,2)");
        });
    }
}
