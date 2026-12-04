namespace KolapataPay.Domain;

/// <summary>Payment lifecycle. PENDING -&gt; AUTHORIZED -&gt; CAPTURED, or FAILED at any point before capture; a captured payment can be refunded -&gt; REFUNDED.</summary>
public enum PaymentStatus
{
    PENDING,
    AUTHORIZED,
    CAPTURED,
    FAILED,
    REFUNDED
}
