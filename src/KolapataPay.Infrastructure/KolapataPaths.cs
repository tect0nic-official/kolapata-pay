namespace KolapataPay.Infrastructure;

/// <summary>All file output (SQLite db, config, emitted shapes) lives under &lt;cwd&gt;/data so `dotnet run` from the Api folder just works. The one-click commander fixture lives under &lt;cwd&gt;/fixtures.</summary>
public static class KolapataPaths
{
    public static string DataDir => Path.Combine(Directory.GetCurrentDirectory(), "data");
    public static string EmittedDir => Path.Combine(DataDir, "emitted");
    public static string CompactFixturePath => Path.Combine(Directory.GetCurrentDirectory(), "fixtures", "scenario-Kolapata.compact.json");
}
