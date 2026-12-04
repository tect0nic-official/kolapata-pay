using System.Text.Json;
using KolapataPay.Application.Payments;

namespace KolapataPay.Api.Middleware;

/// <summary>
/// Maps domain/application exceptions to HTTP statuses with one error shape:
/// { "error": { "code", "message", "trace_id" } }.
/// Codes are frozen by the Unified Contract (decision 7):
/// LEDGER_TIMEOUT, INSUFFICIENT_BALANCE, INVALID_STATE, PAYMENT_NOT_FOUND,
/// VALIDATION_ERROR. A 503 with code LEDGER_TIMEOUT is never hidden or rewritten.
/// </summary>
public sealed class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException)
        {
            // The client disconnected: nothing to answer, and it is not a server error.
            throw;
        }
        catch (Exception ex)
        {
            var (status, code) = ex switch
            {
                LedgerTimeoutException => (StatusCodes.Status503ServiceUnavailable, "LEDGER_TIMEOUT"),
                PaymentNotFoundException => (StatusCodes.Status404NotFound, "PAYMENT_NOT_FOUND"),
                InsufficientBalanceException => (StatusCodes.Status422UnprocessableEntity, "INSUFFICIENT_BALANCE"),
                ValidationException => (StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR"),
                ArgumentOutOfRangeException => (StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR"),
                ArgumentException => (StatusCodes.Status422UnprocessableEntity, "VALIDATION_ERROR"),
                InvalidOperationException => (StatusCodes.Status409Conflict, "INVALID_STATE"),
                _ => (StatusCodes.Status500InternalServerError, "INTERNAL_ERROR"),
            };
            _logger.LogError(ex, "Request failed: {Code} trace={TraceId}", code, context.TraceIdentifier);
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new
            {
                error = new { code, message = ex.Message, trace_id = context.TraceIdentifier }
            }));
        }
    }
}
