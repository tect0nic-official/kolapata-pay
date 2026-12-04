using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace KolapataPay.Infrastructure.Persistence;

/// <summary>
/// Runs on every SQLite connection open:
/// - journal_mode=WAL: one writer + many concurrent readers (set once, it sticks,
///   but re-asserting per connection costs nothing).
/// - synchronous=NORMAL: a WAL commit does not fsync on every transaction.
///   On a slow/shared disk, FULL synchronous makes every SaveChanges wait on
///   fsync, which serialises all 80 burst requests behind disk latency instead
///   of behind the pool. For a demo database this trade-off is correct:
///   a crash could lose the last committed transactions, never corrupt the file.
/// </summary>
public sealed class SqlitePragmasInterceptor : DbConnectionInterceptor
{
    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
        => ApplyPragmas(connection);

    public override Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        ApplyPragmas(connection);
        return Task.CompletedTask;
    }

    private static void ApplyPragmas(DbConnection connection)
    {
        using var command = connection.CreateCommand();
        command.CommandText = "PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;";
        command.ExecuteNonQuery();
    }
}
