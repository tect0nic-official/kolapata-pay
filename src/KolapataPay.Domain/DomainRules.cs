namespace KolapataPay.Domain;

/// <summary>Domain rules that never change, whatever the framework or database is.</summary>
public static class DomainRules
{
    /// <summary>An account can never be debited below zero.</summary>
    public static void RequireSufficientBalance(Account account, decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be greater than zero.");
        if (account.Balance < amount)
            throw new InvalidOperationException($"Insufficient balance: account has {account.Balance} {account.Currency}, needs {amount}.");
    }

    /// <summary>Double-entry: the sum of debits must equal the sum of credits.</summary>
    public static void RequireBalanced(IEnumerable<LedgerEntry> entries)
    {
        var debits = entries.Where(e => e.Side == EntrySide.Debit).Sum(e => e.Amount);
        var credits = entries.Where(e => e.Side == EntrySide.Credit).Sum(e => e.Amount);
        if (debits != credits)
            throw new InvalidOperationException($"Ledger is not balanced: debits {debits} != credits {credits}.");
    }
}
