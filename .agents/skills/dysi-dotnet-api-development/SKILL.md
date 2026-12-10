---
name: dysi-dotnet-api-development
description: >-
  Guides ASP.NET Core (.NET 10) Web API development in Backend/Dotnet/, including
  controllers, service/repository layering, DTOs, validation, dependency injection,
  error handling, logging, authentication/authorization, and API testing. Use when
  creating or modifying backend API code.
---

# DySi .NET API Development

## Purpose

Establish consistent standards for developing and evolving the DySi ASP.NET Core Web API (`Backend/Dotnet/Dysi.Api.csproj`) cleanly, securely, and in alignment with the existing .NET 10 codebase.

## When to Use This Skill

- Adding or modifying REST endpoints in `Backend/Dotnet/Controllers/`.
- Introducing or updating DTOs in `Backend/Dotnet/DTOs/`.
- Extracting or adding business services/repositories and registering them via DI in `Backend/Dotnet/Program.cs`.
- Configuring middleware, CORS, error handling, logging, or authentication/authorization.
- Testing API endpoints and verifying backward compatibility with the Angular frontend.

## Required Project Context

- **Framework:** ASP.NET Core Web API targeting `net10.0` (`Nullable` and `ImplicitUsings` enabled).
- **Packages:** `Microsoft.EntityFrameworkCore.SqlServer` `10.0.3`, `Design` `10.0.3`, `Tools` `10.0.3`, `Swashbuckle.AspNetCore` `11.0.1`.
- **Current Structure (`Backend/Dotnet/`):**
  - Entry point & middleware: `Program.cs` (registers `AddControllers`, `AddDbContext<AppDbContext>` with `EnableRetryOnFailure()`, CORS policy `"AngularPolicy"`, Swagger, `UseHttpsRedirection`, `UseRouting`, `UseCors`, `UseAuthorization`, `MapControllers`).
  - Controllers:
    - `Controllers/WebsitesController.cs` (`api/websites` — `GET`, `POST`, `GET /{id}`)
    - `Controllers/WebsiteProjectRequestsController.cs` (`api/WebsiteProjectRequests` — `POST`, `GET`, `GET /{id:int}`, `PATCH /{id:int}/status`, `PATCH /{id:int}/assign`, `POST /{id:int}/comments`)
  - DTOs: `DTOs/CreateWebsiteProjectRequestDto.cs`, `DTOs/ProjectRequestAdminDtos.cs`
  - Entities: `Models/Website.cs`, `Models/WebsiteProjectRequest.cs`, `Models/WebsiteProjectAlternativeDomain.cs`, `Models/WebsiteProjectComment.cs`
  - DbContext: `Data/AppDbContext.cs`
  - Local ports (`Properties/launchSettings.json`): HTTP `http://localhost:5292`, HTTPS `https://localhost:7076`.
- **Known Architectural Baseline:** Current controllers inject `AppDbContext` directly and have no `[Authorize]` attributes or dedicated service layer yet. As features grow (especially multi-tenancy and auth), introduce clean service interfaces (`Services/`) and keep controllers thin without breaking existing endpoints.

## Step-by-Step Implementation Guidelines

1. **Inspect Existing Endpoints & Frontend Consumers:**
   - Check `Backend/Dotnet/Controllers/` and `Frontend/src/app/core/services/` to ensure route shapes, JSON property casing (default camelCase), and response contracts stay backward-compatible.
2. **Design DTOs (Never Expose Raw Entities on Write Endpoints):**
   - Create explicit request and response DTOs in `Backend/Dotnet/DTOs/` with `System.ComponentModel.DataAnnotations` (`[Required]`, `[MaxLength]`, `[EmailAddress]`, `[Range]`, etc.).
   - Avoid binding EF Core entity models directly in `[HttpPost]` / `[HttpPut]` / `[HttpPatch]` actions (unlike the legacy `WebsitesController.CreateWebsite`, new endpoints must use DTOs to prevent over-posting).
3. **Separate Business Logic into Services:**
   - For non-trivial logic (slug normalization/uniqueness, tenant resolution, publish rules, workflow transitions), create an interface and implementation under `Backend/Dotnet/Services/` and register it as `AddScoped<IMyService, MyService>()` in `Program.cs`.
   - Keep repositories optional unless query reuse warrants them; EF Core `AppDbContext` already acts as Unit of Work/Repository, so avoid thin pass-through wrappers that add no value.
4. **Implement Thin Controllers:**
   - Decorate controllers with `[ApiController]` and explicit `[Route("api/[controller]")]` (or kebab/resource routes consistent with existing conventions).
   - Return accurate HTTP status codes: `200 OK`, `201 Created` (`CreatedAtAction`), `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`.
   - Use `CancellationToken` on async actions and EF Core queries (`ToListAsync(ct)`, `FirstOrDefaultAsync(..., ct)`, `SaveChangesAsync(ct)`).
5. **Error Handling & Structured Logging:**
   - Inject `ILogger<T>` in controllers/services and log warnings/errors with structured placeholders (never log passwords, tokens, or connection strings).
   - Return consistent error payloads (`ProblemDetails` or consistent `{ message = "..." }` responses) without leaking stack traces or SQL errors in production.
6. **Verify Middleware Ordering in `Program.cs`:**
   - Maintain correct ASP.NET Core pipeline order: Exception handling → `UseHttpsRedirection` → `UseRouting` → `UseCors("AngularPolicy")` → `UseAuthentication` (when added) → `UseAuthorization` → `MapControllers`.

## Coding Standards

- Respect C# nullable reference types (`#nullable enable` via project setting); eliminate compiler warnings.
- Use `async`/`await` end-to-end; never block on `.Result` or `.Wait()`.
- Always store and return timestamps in UTC (`DateTime.UtcNow`).
- Trim and normalize user string inputs before validation/persistence.
- Keep Swagger/OpenAPI annotations clean and accurate (`[ProducesResponseType]`).

## Validation and Testing Steps

Run from repository root or `Backend/Dotnet/`:

1. **Build in Release configuration:**
   ```powershell
   dotnet build Backend/Dotnet/Dysi.Api.csproj --configuration Release
   ```
2. **Run automated tests (once a test project exists):**
   ```powershell
   dotnet test
   ```
3. **Verify endpoints manually:**
   - Use `Backend/Dotnet/Dysi.Api.http` or Swagger UI (`/swagger` in Development) to verify status codes, validation failures (`400`), missing resources (`404`), conflict handling (`409`), and auth failures (`401`/`403`).
4. **Check frontend contract alignment:**
   - Verify matching TypeScript interfaces in `Frontend/src/app/core/models/` match the JSON response fields.

## Common Mistakes to Avoid

- Binding EF Core entities directly in controller POST/PUT/PATCH parameters (over-posting vulnerability).
- Returning `200 OK` or redirecting when a resource or tenant slug is not found (must return `404 Not Found`).
- Forgetting `AsNoTracking()` on read-only EF Core queries.
- Putting `UseCors` after `UseAuthorization` or `MapControllers`.
- Leaving `UseSwagger()` exposed in production without confirming whether public API docs are intended.
- Hardcoding connection strings or secrets in `appsettings.json`.

## Security Considerations

- Enforce authentication and authorization (`[Authorize]`, policies, tenant ownership checks) on all non-public endpoints; never trust client-supplied `ownerUid`, `tenantId`, or `role` fields without verifying the authenticated identity.
- Validate all route parameters, query parameters, and request bodies server-side.
- Prevent mass assignment by mapping explicitly from validated DTOs to entities.
- Restrict CORS origins to approved frontend domains (never combine `AllowAnyOrigin()` with `AllowCredentials()`).
