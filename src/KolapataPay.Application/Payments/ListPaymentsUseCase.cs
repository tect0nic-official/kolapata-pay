using KolapataPay.Application.Ports;

namespace KolapataPay.Application.Payments;

/// <summary>Use case: list payments, newest first, with an optional status filter.</summary>
public sealed class ListPaymentsUseCase
{
    private readonly IPaymentRepository _payments;

    public ListPaymentsUseCase(IPaymentRepository payments) => _payments = payments;

    public async Task<ListPaymentsResult> ExecuteAsync(int limit, string? status, CancellationToken ct = default)
    {
        if (limit < 1 || limit > 500)
            throw new ValidationException("limit must be between 1 and 500.");

        var payments = await _payments.ListAsync(limit, status, ct);
        var total = await _payments.CountAsync(status, ct);
        return new ListPaymentsResult(payments.Select(PaymentDto.From).ToList(), total);
    }
}
