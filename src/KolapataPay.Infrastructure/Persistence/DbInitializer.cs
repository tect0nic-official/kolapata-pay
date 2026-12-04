using KolapataPay.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace KolapataPay.Infrastructure.Persistence;

/// <summary>Creates the SQLite database on first start and seeds the clearing + demo accounts.</summary>
public static class DbInitializer
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<KolapataPayDbContext>();
        await db.Database.EnsureCreatedAsync();

        // WAL mode: one writer + many concurrent readers. Without it, an 80-way
        // burst serialises on SQLite's single-writer lock and requests pile up
        // for seconds behind the lock instead of failing fast at the pool.
        // WAL is a persistent property of the database file: set once, it sticks.
        await db.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL;");

        if (await db.Accounts.FindAsync(WellKnownAccounts.Clearing) is null)
            db.Accounts.Add(new Account(WellKnownAccounts.Clearing, "Kolapata Clearing", 0m));

        if (await db.Accounts.FindAsync(WellKnownAccounts.DemoCustomer) is null)
            db.Accounts.Add(new Account(WellKnownAccounts.DemoCustomer, "Demo Customer", 100_000m));

        await db.SaveChangesAsync();
    }
}
