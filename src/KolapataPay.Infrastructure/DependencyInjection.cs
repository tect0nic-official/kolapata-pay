using KolapataPay.Application.Ports;
using KolapataPay.Infrastructure.Config;
using KolapataPay.Infrastructure.Emitter;
using KolapataPay.Infrastructure.Events;
using KolapataPay.Infrastructure.Load;
using KolapataPay.Infrastructure.Persistence;
using KolapataPay.Infrastructure.Pool;
using KolapataPay.Infrastructure.Psp;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace KolapataPay.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        // SQLite file under <cwd>/data — absolute path so it works no matter how the app is launched.
        var raw = configuration.GetConnectionString("KolapataPay") ?? "Data Source=data/kolapata-pay.db";
        var path = raw.Replace("Data Source=", "", StringComparison.OrdinalIgnoreCase).Trim();
        if (!Path.IsPathRooted(path))
            path = Path.Combine(Directory.GetCurrentDirectory(), path);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);

        services.AddDbContext<KolapataPayDbContext>(o => o
            .UseSqlite($"Data Source={path}")
            .AddInterceptors(new SqlitePragmasInterceptor()));

        services.AddScoped<IPaymentRepository, EfPaymentRepository>();
        services.AddScoped<ILedgerRepository, EfLedgerRepository>();
        services.AddScoped<IAccountRepository, EfAccountRepository>();

        services.AddSingleton<IPspGateway, MockPspGateway>();
        services.AddSingleton<ILedgerPool>(sp =>
            new LedgerPool(int.TryParse(configuration.GetSection("KolapataPay")["PoolMaxConnections"], out var poolSize) ? poolSize : 200));
        services.AddSingleton<IEmitter, FileEmitter>();
        services.AddSingleton<IEventPublisher, EventPublisher>();
        services.AddSingleton<IConfigStore, InMemoryConfigStore>();
        services.AddSingleton<ILoadRunner, SelfLoadRunner>();

        return services;
    }
}
