# Kolapata Pay backend — Docker image for live deploy (Render / VPS)
# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/KolapataPay.Api/KolapataPay.Api.csproj -c Release -o /app/publish

# Run stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
# Program.cs binds 0.0.0.0:$PORT (default 8090) — Render sets PORT itself.
EXPOSE 8090
ENTRYPOINT ["dotnet", "KolapataPay.Api.dll"]
