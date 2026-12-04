using KolapataPay.Api.Middleware;
using KolapataPay.Api.Services;
using KolapataPay.Application.Payments;
using KolapataPay.Infrastructure;
using KolapataPay.Infrastructure.Persistence;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

// Fixed port: 8090. NOT 8080 — the commander's Go core uses 8080 (Unified Contract, decision 11).
// Live deploy: bind all interfaces, and honour the PORT env var (Render sets it).
var livePort = Environment.GetEnvironmentVariable("PORT") ?? "8090";
builder.WebHost.UseUrls($"http://0.0.0.0:{livePort}");

builder.Services.AddControllers().AddJsonOptions(o =>
{
    // The contract is snake_case JSON everywhere (repo API_CONTRACT.md).
    o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower;
});
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

// Application use cases (Domain stays pure: no framework types reach it).
builder.Services.AddScoped<CreatePaymentUseCase>();
builder.Services.AddScoped<CapturePaymentUseCase>();
builder.Services.AddScoped<RefundPaymentUseCase>();
builder.Services.AddScoped<GetPaymentStatusUseCase>();
builder.Services.AddScoped<ListPaymentsUseCase>();

builder.Services.AddInfrastructure(builder.Configuration);

// "Send to AI" (POST /admin/send-to-ai): HttpClient for the commander ingestion call.
// Direct connection, never via a proxy: the commander is a peer service
// (local stub in tests, the VPS in the demo), not a public web host.
builder.Services.AddHttpClient("commander", c => c.Timeout = TimeSpan.FromSeconds(30))
    .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { UseProxy = false });
builder.Services.AddScoped<CommanderForwarder>();

// Emitter auto-write: fixtures/scenario-Kolapata.compact.json every 5 seconds.
builder.Services.AddHostedService<EmitterSnapshotService>();

// Structured JSON logs (trace id is added per request by RequestTelemetryMiddleware).
builder.Logging.AddJsonConsole();

var app = builder.Build();

// Telemetry is outermost so it records the final status code, including 503s.
app.UseMiddleware<RequestTelemetryMiddleware>();
app.UseMiddleware<ErrorHandlingMiddleware>();
app.UseCors();
app.MapControllers();

await DbInitializer.SeedAsync(app.Services);

app.Run();
