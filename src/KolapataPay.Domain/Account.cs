namespace KolapataPay.Domain;

/// <summary>A money account. Debit is guarded by the balance rule: an account can never go below zero.</summary>
public sealed class Account
{
    public Guid Id { get; private set; }
    public string Owner { get; private set; } = string.Empty;
    public decimal Balance { get; private set; }
    public string Currency { get; private set; } = "BDT";
    public DateTime CreatedAt { get; private set; }

    private Account() { } // EF Core

    public Account(string owner, decimal openingBalance, string currency = "BDT")
        : this(Guid.NewGuid(), owner, openingBalance, currency)
    {
    }

    public Account(Guid id, string owner, decimal openingBalance, string currency = "BDT")
    {
        if (string.IsNullOrWhiteSpace(owner)) throw new ArgumentException("Owner is required.", nameof(owner));
        if (openingBalance < 0) throw new ArgumentOutOfRangeException(nameof(openingBalance), "Opening balance cannot be negative.");
        Id = id;
        Owner = owner;
        Balance = openingBalance;
        Currency = currency;
        CreatedAt = DateTime.UtcNow;
    }

    public void Debit(decimal amount)
    {
        DomainRules.RequireSufficientBalance(this, amount);
        Balance -= amount;
    }

    public void Credit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Credit amount must be greater than zero.");
        Balance += amount;
    }
}
