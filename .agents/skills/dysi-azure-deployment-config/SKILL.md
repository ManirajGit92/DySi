---
name: dysi-azure-deployment-config
description: >-
  Guides Azure App Service deployment, Azure SQL connectivity, CORS, environment
  configuration, GitHub Actions OIDC CI/CD, production diagnostics, and safe rollout
  or rollback for the DySi .NET API and Firebase-hosted Angular frontend. Use when
  configuring deployment, environments, CORS, or production troubleshooting.
---

# DySi Azure Deployment and Configuration

## Purpose

Ensure safe, repeatable configuration, deployment, diagnostics, and rollback practices for the DySi ASP.NET Core API on Azure App Service (`dysi-web-app`), Azure SQL connectivity, GitHub Actions CI/CD, and the Firebase-hosted Angular frontend (`dysi.web.app`).

## When to Use This Skill

- Updating `.github/workflows/deploy-dysi-api.yml` or CI/CD build/deploy steps.
- Configuring Azure App Service settings, Connection Strings, CORS origins, or `ASPNETCORE_ENVIRONMENT`.
- Updating `Frontend/src/environments/environment.ts` / `environment.prod.ts` or `Frontend/firebase.json`.
- Diagnosing Azure App Service startup failures, Azure SQL connection errors, or CORS issues in production.
- Planning safe schema + code deployments and rollback procedures.

## Required Project Context

- **Backend CI/CD (`.github/workflows/deploy-dysi-api.yml`):**
  - Triggers on `push` to `main` and `workflow_dispatch`.
  - `build` job (`ubuntu-latest`): .NET `10.0.x` → `dotnet restore` → `dotnet build --configuration Release --no-restore` → `dotnet publish --configuration Release --no-build -o ./publish` → uploads artifact `dysi-api`.
  - `deploy` job: downloads `dysi-api`, authenticates via GitHub OIDC (`azure/login@v2` using `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` secrets), deploys via `azure/webapps-deploy@v3` to Azure Web App `dysi-web-app`.
- **Backend Runtime Configuration (`Backend/Dotnet/Program.cs`, `appsettings.json`):**
  - SQL Server configured with `ConnectionStrings:DefaultConnection` and `EnableRetryOnFailure()` (handles Azure SQL transient errors).
  - CORS policy `"AngularPolicy"` currently allows `http://localhost:4200` and `https://dysi.web.app` with `AllowAnyHeader()` and `AllowAnyMethod()`.
  - `UseSwagger()` / `UseSwaggerUI()` is currently enabled unconditionally.
- **Frontend Hosting (`Frontend/firebase.json`, `Frontend/.firebaserc`):**
  - Firebase Hosting site `dysi` (`https://dysi.web.app`), serving `dist/firestore-crud/browser` with SPA rewrite `** -> /index.html`.
  - Production Angular build (`ng build`) replaces `src/environments/environment.ts` with `src/environments/environment.prod.ts` (pointing `apiBaseUrl` to the Azure App Service `/api` endpoint).

## Step-by-Step Implementation Guidelines

1. **Manage Environment-Specific Settings Cleanly:**
   - **Local Backend:** Use `dotnet user-secrets` (matching `<UserSecretsId>` in `Dysi.Api.csproj`) for `ConnectionStrings:DefaultConnection` and auth settings.
   - **Azure App Service:** Configure `ConnectionStrings__DefaultConnection` (under Connection Strings as `SQLAzure`) and any custom keys under Environment Variables / Application Settings — never commit them to `appsettings.json`.
   - **Frontend:** Keep local API URL (`http://localhost:5292/api`) in `environment.ts` and production Azure API URL in `environment.prod.ts`.
2. **Configure CORS Safely:**
   - Update allowed origins in `Program.cs` (or load them from configuration `Cors:AllowedOrigins`) whenever a new frontend origin or custom domain is introduced.
   - Keep `app.UseCors("AngularPolicy")` positioned after `UseRouting()` and before `UseAuthentication()` / `UseAuthorization()` / `MapControllers()`.
   - Never use `AllowAnyOrigin()` with `AllowCredentials()`.
3. **Ensure Reliable Azure SQL Connectivity:**
   - Keep `EnableRetryOnFailure()` enabled on `UseSqlServer(...)`.
   - Verify Azure SQL firewall rules allow Azure services (or configured outbound IPs / Private Endpoint) and use encrypted TLS connections (`Encrypt=True;TrustServerCertificate=False`).
   - Apply EF Core migrations intentionally (generate idempotent SQL scripts via `dotnet ef migrations script --idempotent` for review before production rollout).
4. **Coordinate Safe Deployments & Rollbacks:**
   - **Expand-then-contract for DB changes:** Deploy additive schema changes (nullable columns, new tables, new indexes) **before** or together with code that uses them; only drop/rename old columns in a later release after verifying stability.
   - **Pre-deploy verification:** Always run `dotnet build --configuration Release` and `dotnet publish --configuration Release` locally before pushing to `main`.
   - **Rollback readiness:** Because `.github/workflows/deploy-dysi-api.yml` deploys directly on push to `main`, keep commits atomic and reversible; if a deployment regresses, redeploy the previous known-good commit/artifact or revert the PR. Consider deployment slots (staging → swap) when traffic grows.
5. **Production Diagnostics:**
   - Use Azure App Service **Log Stream**, **Application Logs**, and **Kudu / Diagnose and solve problems** to inspect startup exceptions (e.g., missing `DefaultConnection`, EF migration mismatch, HTTP 500s).
   - Add a lightweight health endpoint (e.g., `/health` via `AddHealthChecks()`) if health monitoring is requested, without exposing secrets or connection strings.

## Coding Standards

- Keep GitHub Actions workflows minimal with least-privilege `permissions:` (`contents: read`, `id-token: write` only on deploy job).
- Never print environment variables or connection strings in GitHub Actions logs or API responses.
- Keep `appsettings.json` free of environment-specific secrets; document required setting names (without values) in `docs/ARCHITECTURE.md`.

## Validation and Testing Steps

1. **Validate .NET Release Build & Publish:**
   ```powershell
   dotnet build Backend/Dotnet/Dysi.Api.csproj --configuration Release
   dotnet publish Backend/Dotnet/Dysi.Api.csproj --configuration Release -o Backend/Dotnet/publish-check
   ```
   (Delete temporary `publish-check` output afterward; do not commit it.)
2. **Validate Angular Production Build:**
   ```powershell
   npm run build
   ```
   (Run in `Frontend/`; verify `dist/firestore-crud/browser` builds cleanly with `environment.prod.ts`.)
3. **Post-Deploy Smoke Checks:**
   - Verify CORS preflight (`OPTIONS`) from `https://dysi.web.app`.
   - Verify key read endpoints respond with expected status codes and Azure SQL connectivity is healthy.
   - Verify unknown tenant slugs return `404` and `/official` loads properly on Firebase Hosting SPA rewrite.

## Common Mistakes to Avoid

- Pushing breaking database changes to `main` before applying migrations to Azure SQL.
- Putting real connection strings or keys into `appsettings.json` or GitHub workflow YAML.
- Forgetting to add a new custom domain or staging origin to the CORS policy, causing browser CORS failures.
- Leaving `UseSwagger()` open in production if not explicitly approved for public exposure.
- Deploying Frontend changes without verifying `environment.prod.ts` matches the active Azure App Service URL.

## Security Considerations

- Continue using GitHub OIDC (`azure/login@v2` with federated credentials) instead of long-lived publish profiles or client secrets.
- Restrict `AllowedHosts` in production if appropriate and enforce HTTPS (`UseHttpsRedirection()` + HSTS in production).
- Ensure Azure App Service TLS minimum version is 1.2+ and FTPS/basic auth are disabled where not needed.
