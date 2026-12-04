using KolapataPay.Api.Models;
using KolapataPay.Application.Payments;
using Microsoft.AspNetCore.Mvc;

namespace KolapataPay.Api.Controllers;

/// <summary>
/// Payments. Contract (Unified Contract, decisions 1–2, 4, 8):
/// - Idempotency-Key is an HTTP HEADER, required on POST /payments.
///   Missing header -&gt; 422 VALIDATION_ERROR. A repeated header returns the
///   original payment with 200, never a second charge.
/// - Body uses payer_account / payee_account ("acc-rahim" / "acc-shop").
/// - A refund ends in status REFUNDED (badge: purple).
/// </summary>
[ApiController]
[Route("payments")]
public sealed class PaymentsController : ControllerBase
{
    private readonly CreatePaymentUseCase _create;
    private readonly GetPaymentStatusUseCase _get;
    private readonly ListPaymentsUseCase _list;
    private readonly RefundPaymentUseCase _refund;
    private readonly ILogger<PaymentsController> _logger;

    public PaymentsController(
        CreatePaymentUseCase create,
        GetPaymentStatusUseCase get,
        ListPaymentsUseCase list,
        RefundPaymentUseCase refund,
        ILogger<PaymentsController> logger)
    {
        _create = create;
        _get = get;
        _list = list;
        _refund = refund;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePaymentRequest req, CancellationToken ct)
    {
        if (!Request.Headers.TryGetValue("Idempotency-Key", out var keyValues)
            || string.IsNullOrWhiteSpace(keyValues.FirstOrDefault()))
            throw new ValidationException("Idempotency-Key header is required.");
        var key = keyValues.First()!;

        var payer = string.IsNullOrWhiteSpace(req.PayerAccount) ? AccountAliases.DemoCustomerAlias : req.PayerAccount;
        var payee = string.IsNullOrWhiteSpace(req.PayeeAccount) ? AccountAliases.ShopAlias : req.PayeeAccount;
        var currency = string.IsNullOrWhiteSpace(req.Currency) ? "BDT" : req.Currency;

        var outcome = await _create.ExecuteAsync(payer, payee, req.Amount, currency, key, ct);
        _logger.LogInformation("Payment {PaymentId} status={Status} trace={TraceId}",
            outcome.Payment.Id, outcome.Payment.Status, HttpContext.TraceIdentifier);

        // Idempotent replay returns the original payment with 200; a new payment returns 201.
        return outcome.Created
            ? CreatedAtAction(nameof(Get), new { id = outcome.Payment.Id }, ToResponse(outcome.Payment))
            : Ok(ToResponse(outcome.Payment));
    }

    /// <summary>List payments, newest first. ?limit=50 (1–500), ?status=CAPTURED.</summary>
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int? limit, [FromQuery] string? status, CancellationToken ct)
    {
        var result = await _list.ExecuteAsync(limit ?? 50, status, ct);
        return Ok(new
        {
            payments = result.Payments.Select(ToResponse).ToList(),
            total = result.Total,
        });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id, CancellationToken ct)
    {
        var result = await _get.ExecuteAsync(id, ct);
        return Ok(ToResponse(result));
    }

    [HttpPost("{id:guid}/refund")]
    public async Task<IActionResult> Refund(Guid id, CancellationToken ct)
    {
        var result = await _refund.ExecuteAsync(id, ct);
        return Ok(ToResponse(result));
    }

    private static PaymentResponse ToResponse(PaymentDto d) => new(
        d.Id, d.IdempotencyKey, d.Amount, d.Currency, d.Status, d.Psp,
        d.FailureCode, d.PayerAccount, d.PayeeAccount, d.Refunded, d.CreatedAt);
}
