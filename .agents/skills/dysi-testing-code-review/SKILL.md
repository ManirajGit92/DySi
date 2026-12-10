---
name: dysi-testing-code-review
description: >-
  Guides verification, testing, and code review across DySi: Angular builds and
  Vitest unit tests, .NET builds and API integration tests, EF Core/SQL validation,
  multi-tenant isolation verification, regression checks, and security review. Use
  after implementing changes or when reviewing code.
---

# DySi Testing and Code Review

## Purpose

Provide a repeatable verification and review checklist so every change to DySi is built, tested, checked for regressions, and reviewed for code quality, multi-tenant isolation, and security before reporting completion.

## When to Use This Skill

- After implementing any frontend, backend, database, or configuration change (Step 5 and Step 6 of the `AGENTS.md` workflow).
- When writing or updating unit tests, API integration tests, or multi-tenant isolation tests.
- When performing a code review or security review of a PR or branch.

## Required Project Context

- **Frontend Testing (`Frontend/`):**
  - Test runner: Vitest `^4.0.8` with `jsdom` `^28.0.0` via `@angular/build:unit-test` (`Frontend/vitest.config.ts`).
  - Existing spec files: `src/app/app.spec.ts`, `src/app/core/services/notification.service.spec.ts`, `src/app/pages/booking/booking-page.spec.ts`, `src/app/pages/test/test.spec.ts`.
  - Commands: `npm run build`, `npm test`.
- **Backend Testing (`Backend/Dotnet/`):**
  - Target: `Dysi.Api.csproj` (`net10.0`).
  - Manual HTTP file: `Backend/Dotnet/Dysi.Api.http`.
  - **Current Gap:** No automated xUnit/NUnit/MSTest project exists yet in `Backend/`. When backend tests are approved/requested, create a sibling test project (e.g., `Backend/Dotnet.Tests/Dysi.Api.Tests.csproj`) using xUnit and `WebApplicationFactory<Program>` for integration testing.

## Step-by-Step Implementation Guidelines

1. **Run Frontend Build & Unit Tests (When `Frontend/` Changed):**
   - From `Frontend/`, run `npm run build` (production configuration) to catch TypeScript strict errors, template errors, and bundle issues.
   - Run `npm test` to execute Vitest unit tests.
   - Add targeted `.spec.ts` unit tests for new services, guards, resolvers, slug validators, and state logic.
2. **Run Backend Build & API Tests (When `Backend/` Changed):**
   - Run `dotnet build Backend/Dotnet/Dysi.Api.csproj --configuration Release` and verify zero errors (and address any new nullable/compiler warnings).
   - If a test project exists, run `dotnet test`.
   - Exercise affected endpoints (happy path, invalid input `400`, unauthorized `401`, forbidden `403`, not found `404`, conflict `409`) via integration tests or `Dysi.Api.http`.
3. **Validate Database & Migrations (When Schema Changed):**
   - Inspect generated migration `Up()` and `Down()` methods for data-loss risks.
   - Run `dotnet ef migrations script --idempotent --project Backend/Dotnet/Dysi.Api.csproj` to confirm clean SQL generation.
   - Verify unique indexes, foreign keys, and decimal/string column lengths.
4. **Verify Multi-Tenant Isolation & Public Availability:**
   - Confirm `/official` still loads and renders properly.
   - Confirm published + permitted-status `/{slug}` returns `200` with only that tenant's data.
   - Confirm unpublished `/{slug}` or restricted-status `/{slug}` returns `404` (never redirects to `/official`).
   - Confirm unknown `/{slug}` returns `404` (never redirects to `/official` and never falls back to another tenant's data).
   - Confirm Tenant A cannot read or mutate Tenant B's `/{slug}/admin` data via API (`403 Forbidden`).
5. **Perform Regression & Code Quality Review:**
   - Review `git status` and `git diff` to ensure **only** files relevant to the approved requirement were modified.
   - Check for code duplication, unused imports, leftover `console.log` statements, hardcoded URLs, or swallowed errors.
   - Verify backward compatibility of existing routes (`/admin`, `/super-admin`, `/services`, `/bookTicket`, `/add-feedback`, `/profile`, `/gym`) and existing API contracts (`api/websites`, `api/WebsiteProjectRequests`).
6. **Perform Security Review:**
   - Confirm zero secrets, connection strings, or API keys in diff.
   - Confirm backend enforces auth and tenant ownership (not just Angular guards).
   - Confirm write endpoints use DTOs with validation (no direct entity binding / over-posting).

## Coding Standards for Tests

- Keep unit tests deterministic, isolated, and fast (mock `HttpClient` with `provideHttpClientTesting()`, mock Firebase/services cleanly).
- Name test cases clearly by behavior and expected outcome (e.g., `returns 404 for unpublished website slug`).
- Test edge cases explicitly: empty lists, null optional fields, reserved slugs, cross-tenant IDs, and API error responses.

## Validation and Testing Steps

Summary verification commands:

```powershell
# Frontend (run in Frontend/)
npm run build
npm test

# Backend (run from repo root)
dotnet build Backend/Dotnet/Dysi.Api.csproj --configuration Release

# Diff & hygiene check
git status --short
git diff --stat
```

## Common Mistakes to Avoid

- Reporting a task "done" after only running `ng serve` without running `npm run build` (which catches production strictness and `environment.prod.ts` issues).
- Testing only the happy path and skipping `400`, `401`, `403`, `404`, and cross-tenant scenarios.
- Leaving temporary build/publish folders or untracked screenshots in the repo.
- Modifying unrelated files or refactoring outside the approved requirement scope.
