using KolapataPay.Domain;

namespace KolapataPay.Application.Payments;

/// <summary>
/// Wire names for accounts (Unified Contract, decision 2).
/// The frontend sends and receives account ids as "acc-rahim" (the demo
/// customer) and "acc-shop" (the shop / clearing account); the domain stores
/// Guids. Raw Guid strings are accepted too.
/// </summary>
public static class AccountAliases
{
    public const string DemoCustomerAlias = "acc-rahim";
    public const string ShopAlias = "acc-shop";

    public static string ToAlias(Guid id)
        => id == WellKnownAccounts.DemoCustomer ? DemoCustomerAlias
         : id == WellKnownAccounts.Clearing ? ShopAlias
         : id.ToString();

    /// <summary>Resolves a wire account id to a Guid. Null = unknown (not an alias, not a Guid).</summary>
    public static Guid? FromAlias(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (value == DemoCustomerAlias) return WellKnownAccounts.DemoCustomer;
        if (value == ShopAlias) return WellKnownAccounts.Clearing;
        return Guid.TryParse(value, out var id) ? id : null;
    }
}
