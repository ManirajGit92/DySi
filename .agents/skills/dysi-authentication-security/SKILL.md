---
name: dysi-authentication-security
description: >-
  Guides authentication, authorization, RBAC, tenant ownership enforcement, secure
  API endpoints, input validation, secret management, and cross-tenant data protection
  across DySi's Angular frontend, ASP.NET Core API, and Firebase rules. Use for any
  auth, permission, or security task.
---

# DySi Authentication and Security

## Purpose

Provide concrete security and authorization standards for DySi so that authentication, role-based access control, tenant ownership, input validation, and secret management are enforced consistently across the backend API, Firestore rules, and Angular frontend.

## When to Use This Skill

- Implementing or updating authentication (Firebase Auth token verification, JWT bearer auth in ASP.NET Core, HTTP auth interceptors in Angular).
- Adding or modifying RBAC roles (Super Admin, Customer/Tenant Admin, regular user) or tenant ownership checks.
- Securing new or existing ASP.NET Core endpoints or Firestore security rules (`Frontend/firestore.rules`).
- Auditing input validation, CORS, secret management, or cross-tenant access protection.

## Required Project Context

- **Current Frontend Auth:** Firebase Authentication via `@angular/fire/auth` in `Frontend/src/app/core/services/website-data.service.ts` (Google popup, Email/Password sign-in, register, password reset, password change).
- **Current Frontend RBAC & Guard:** `Frontend/src/app/core/guards/super-admin.guard.ts` checks `WebsiteDataService.user$` and `isSuperAdmin$`. Role documents live in Firestore collections (`users`, `admins`, `super_admin`, `restricted_users`, `allowed_users`, `admin_sections_permissions`, `access_control`).
- **Current Firestore Security Rules:** `Frontend/firestore.rules` enforces `isRestricted()`, `isAdmin()`, and `isSuperAdmin()`.
- **Current Backend Security Gap (Important):** `Backend/Dotnet/Program.cs` calls `app.UseAuthorization()` but does **not** yet configure `AddAuthentication()` / JWT / Firebase ID token verification, and `WebsitesController` and `WebsiteProjectRequestsController` currently have **no** `[Authorize]` attributes. Any new protected endpoint or auth hardening work must address backend verification properly.
- **Secrets Handling:**
  - Backend: `Backend/Dotnet/appsettings.json` has an empty `DefaultConnection`; `Dysi.Api.csproj` defines `<UserSecretsId>` for local dev; production uses Azure App Service Configuration.
  - Cloud Functions: `Frontend/functions/lib/index.js` uses Firebase secret `BREVO_API_KEY` via `defineSecret`.
  - GitHub Actions: `.github/workflows/deploy-dysi-api.yml` uses GitHub OIDC (`AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`).

## Step-by-Step Implementation Guidelines

1. **Enforce Authentication on the Backend (Defense in Depth):**
   - Never rely solely on Angular guards (`CanActivateFn`) or hiding UI buttons for security.
   - When securing ASP.NET Core endpoints, configure `AddAuthentication(JwtBearerDefaults.AuthenticationScheme)` (e.g., validating Firebase ID tokens or DySi-issued JWTs) and call `app.UseAuthentication()` **before** `app.UseAuthorization()` in `Program.cs`.
   - In Angular, attach the bearer token cleanly via a functional `HttpInterceptorFn` registered in `provideHttpClient(withInterceptors([...]))` in `Frontend/src/app/app.config.ts`.
2. **Enforce Role & Tenant Ownership Server-Side:**
   - Separate public endpoints (`[AllowAnonymous]`: e.g., public published `/{slug}` read, public project request submission if intended) from authenticated/privileged endpoints (`[Authorize]` with explicit roles/policies).
   - For every tenant-scoped endpoint (including `/{slug}/admin` APIs), derive the caller's identity (`sub` / `uid` / `email` / roles) from the validated token claims — **never** from request body fields or query parameters.
   - Verify that the caller either owns/administers the target website (`website.OwnerId == callerId` or explicit tenant membership) OR holds the `SuperAdmin` role. Return `403 Forbidden` otherwise.
3. **Prevent Cross-Tenant Data Access (IDOR Protection):**
   - Never fetch or mutate a record by integer/string `id` alone without verifying it belongs to the target tenant and authorized caller.
   - Filter every tenant query in SQL Server and Firestore by the verified tenant/website identifier.
   - Do not expose sensitive internal fields (owner PII, project budgets, internal admin comments, user lists) in unauthenticated or cross-tenant responses.
4. **Validate All Inputs:**
   - Apply `DataAnnotations` (or FluentValidation if introduced) on every backend DTO.
   - Validate enum/status allowlists explicitly (as done for `allowedStatuses` in `WebsiteProjectRequestsController`).
   - Validate slug format, domain format, URLs (allow only `http://` / `https://` for external links/images), and file upload types/sizes.
5. **Manage Secrets Safely:**
   - Store local backend secrets in `dotnet user-secrets` (never commit `appsettings.Development.json` with secrets or put secrets in `appsettings.json`).
   - Store production backend secrets in Azure App Service Application Settings / Connection Strings (or Azure Key Vault references).
   - Store Cloud Function secrets in Firebase Secret Manager (`defineSecret`).
   - Never put private API keys (such as Brevo keys) into Angular `environment.ts` / `environment.prod.ts` — route email/secret-bearing calls through backend or Cloud Functions.
6. **Harden Firestore Rules (When Touching Firestore):**
   - Avoid relying on hardcoded admin emails when migrating/scaling RBAC.
   - Ensure tenant collections (`sites`, `menus`, `sections`, `themeSettings`, `footerSettings`, `headerSettings`) verify `resource.data.ownerUid == request.auth.uid || isSuperAdmin()` on writes.

## Coding Standards

- Default to deny: require `[Authorize]` at the controller level and opt in with `[AllowAnonymous]` only on explicitly public actions.
- Never log JWTs, Authorization headers, passwords, connection strings, or PII in application logs.
- Use parameterized queries (EF Core LINQ); never concatenate untrusted strings into SQL.
- Return generic error messages to clients on `500` errors; log full exception details server-side via `ILogger`.

## Validation and Testing Steps

1. **Auth Matrix Verification:**
   - Unauthenticated request to protected endpoint → `401 Unauthorized`.
   - Authenticated non-admin / Tenant A user calling Tenant B's admin endpoint → `403 Forbidden`.
   - Authenticated Tenant A owner calling Tenant A's admin endpoint → `200 OK` / `204 No Content`.
   - Super Admin calling authorized admin endpoints → `200 OK`.
2. **Input & Over-Posting Checks:**
   - Send invalid DTOs, oversized strings, invalid statuses, and extra read-only properties (e.g., `status`, `isPublished`, `ownerId`) in POST/PATCH payloads; confirm `400 Bad Request` or that protected fields are ignored.
3. **Secret Scan Before Commit:**
   - Run `git diff` and verify zero connection strings, API keys, tokens, or credentials were added.

## Common Mistakes to Avoid

- Treating Angular route guards (`superAdminGuard`, tenant admin guards) as sufficient security without backend `[Authorize]` and ownership checks.
- Trusting `ownerUid`, `userId`, or `authorEmail` sent from the browser without verifying it against the authenticated token.
- Leaving admin endpoints (`GET /api/WebsiteProjectRequests`, `PATCH /status`, `PATCH /assign`, `POST /api/websites`) unauthenticated in production.
- Committing real `Brevo` API keys or SQL connection strings into `environment.ts`, `appsettings.json`, or documentation.
- Allowing unrestricted CORS origins or enabling Swagger UI publicly in production without review.
