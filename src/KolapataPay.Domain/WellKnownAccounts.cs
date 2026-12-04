namespace KolapataPay.Domain;

/// <summary>Well-known accounts, so the demo and the ledger always agree on the same ids.</summary>
public static class WellKnownAccounts
{
    /// <summary>System clearing account: the credit side of every capture, the debit side of every refund.</summary>
    public static readonly Guid Clearing = Guid.Parse("11111111-1111-1111-1111-111111111111");

    /// <summary>Seeded demo customer (opening balance 100,000 BDT). Used when a request has no account id.</summary>
    public static readonly Guid DemoCustomer = Guid.Parse("22222222-2222-2222-2222-222222222222");
}
