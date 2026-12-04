using KolapataPay.Application.Ports;

namespace KolapataPay.Application.Payments;

/// <summary>Use case: read a payment's status.</summary>
public sealed class GetPaymentStatusUseCase
{
    private readonly IPaymentRepository _payments;

    public GetPaymentStatusUseCase(IPaymentRepository payments) => _payments = payments;

    public async Task<PaymentDto> ExecuteAsync(Guid paymentId, CancellationToken ct = default)
    {
        var payment = await _payments.GetByIdAsync(paymentId, ct)
            ?? throw new PaymentNotFoundException(paymentId);
        return PaymentDto.From(payment);
    }
}
