---
name: dysi-multi-tenant-website-management
description: >-
  Guides multi-tenant customer website features in DySi, including slug generation
  and uniqueness, separate original domain mapping, customer-specific content, tenant
  isolation, dual-gate public availability, dynamic Angular routing (/official and
  /{slug}/*), publishing/unpublishing, and /{slug}/admin access. Use for any
  multi-tenant website or routing requirement.
---

# DySi Multi-Tenant Website Management

## Purpose

Ensure every multi-tenant website feature in DySi preserves strict tenant isolation, enforces normalized unique slugs and separate domain storage, validates both publication state and project status, and implements the target URL architecture safely.

## When to Use This Skill

- Implementing or updating customer website resolution, slug generation, or domain mapping.
- Implementing or refactoring `/official`, `/{slug}`, `/{slug}/about`, `/{slug}/services`, `/{slug}/contact`, or `/{slug}/admin`.
- Building website publish/unpublish workflows or public website availability checks.
- Scoping customer content (sections, menus, themes, headers, footers, templates) to individual tenants.

## Required Project Context

- **Target URL Architecture (Required):**
  - `/official` — Existing DySi official website. **Must be preserved.**
  - `/{slug}` — Customer website home page.
  - `/{slug}/about` — Customer about page.
  - `/{slug}/services` — Customer services page.
  - `/{slug}/contact` — Customer contact page.
  - `/{slug}/admin` — Customer administration area.
- **Current Repository State:**
  - `Backend/Dotnet/Models/Website.cs` has `BusinessName`, `BusinessType`, `TemplateName`, `PrimaryColor`, `DomainName`, `IsPublished`, `CreatedAt` (no `Slug`, `NormalizedSlug`, `OwnerId`, or `ProjectRequestId` yet).
  - `Backend/Dotnet/Models/WebsiteProjectRequest.cs` has `PrimaryDomain`, `AlternativeDomains`, `Status` (`New`, `Under Review`, `In Progress`, `Completed`).
  - `Frontend/src/app/core/services/tenant-resolver.service.ts` has `RESERVED_ROUTES`, `normalizeDomain`, `normalizeSubdomain`, `isValidSubdomainFormat`, `isValidDomainFormat`, and Firestore `sites` lookup.
  - `Frontend/src/app/pages/public-site/public-site.ts` exists for rendering a resolved tenant site, but is **not yet registered** in `Frontend/src/app/app.routes.ts`.
  - `Frontend/src/app/core/services/website-data.service.ts` scopes Firestore queries by `activeOwnerUid$`, **but currently falls back to unscoped queries when a tenant has 0 records** — this fallback must **not** be copied and must be eliminated during multi-tenant hardening.

## Step-by-Step Implementation Guidelines

1. **Slug Normalization, Validation, and Uniqueness:**
   - Normalize slugs to lowercase, trimmed, hyphen-separated ASCII (`^[a-z0-9]+(-[a-z0-9]+)*$`), bounded length (e.g., 3–50 characters).
   - Maintain a shared reserved-slug list on **both** backend and frontend (must include `official`, `admin`, `super-admin`, `api`, `assets`, `services`, `about`, `contact`, `bookTicket`, `add-feedback`, `profile`, `gym`, `test`, `login`, `register`, `forgot-password`, `change-password`, `settings`, `public`, `home`, `not-found`, `404`).
   - Enforce slug uniqueness in SQL Server via a unique index on normalized slug; handle collisions deterministically (e.g., `-2`, `-3` suffix during auto-generation or return `409 Conflict` on explicit user selection).
2. **Keep Original Domains and Slugs Separate:**
   - Store the customer's original/requested/custom domain (e.g., `OriginalDomain` / `PrimaryDomain` / `CustomDomain`) in its own column/field, completely separate from `Slug` / `NormalizedSlug`.
   - Generating a slug from a business name or domain must never overwrite the stored original domain.
3. **Dual-Gate Public Website Availability:**
   - Before serving any public customer site (`/{slug}`, `/{slug}/about`, `/{slug}/services`, `/{slug}/contact`), verify **both** conditions on the backend:
     1. Publication state is active (`IsPublished == true`).
     2. Associated project/site status is permitted for public viewing (e.g., approved/completed/active per business rules — not `New`, `Restricted`, `Suspended`, or `Archived`).
   - Never rely on project status alone; a completed project that is unpublished must **not** be publicly accessible.
4. **Strict 404 Handling for Unknown or Unavailable Slugs:**
   - If a slug does not exist, is unpublished, or does not meet status requirements, the backend must return `404 Not Found` and the Angular app must render a dedicated 404 Not Found view.
   - **Never** redirect unknown customer slugs to `/official` or `/` and **never** render default/official DySi content under an unknown `/{slug}`.
5. **Dynamic Angular Routing Order:**
   - Register static/system routes first (`/official`, `/admin`, `/super-admin`, `/services`, `/bookTicket`, `/add-feedback`, `/profile`, `/gym`, `/404`).
   - Register parameterized customer tenant routes (`:slug`, `:slug/about`, `:slug/services`, `:slug/contact`, `:slug/admin`) **after** all static routes, using a resolver or guard that validates the slug via the backend API.
   - Ensure `/official` continues to render the official DySi experience cleanly without tenant interference.
6. **Customer-Specific Content & Publishing:**
   - Every customer content record (pages, sections, menus, theme, header/footer settings, media) must carry a non-null tenant/website identifier (`WebsiteId` / `TenantId` / `OwnerId`) and every query must filter strictly by it.
   - Publish/unpublish endpoints must be authenticated, authorized (tenant owner or Super Admin), and update publication metadata (`IsPublished`, `PublishedAt`/`UpdatedAt`) atomically.
7. **Customer Admin Area (`/{slug}/admin`):**
   - Protect `/{slug}/admin` on the frontend with an auth + tenant-access guard, **and** enforce tenant ownership/role checks on every backend API call made from `/{slug}/admin`.
   - A customer admin for `slug-a` must receive `403 Forbidden` if attempting to read or mutate `slug-b` via API.

## Coding Standards

- Centralize slug normalization and reserved-route checks in a dedicated backend service (and mirror format validation in `TenantResolverService` for UX feedback).
- Never couple official DySi landing state with customer tenant state; clear tenant context (`tenantResolver.setCurrentSite(null)`) when navigating away from a tenant route.
- Use explicit DTOs for public site payload vs. admin site payload (do not leak private owner emails, internal comments, or budget fields on public `/{slug}` responses).

## Validation and Testing Steps

1. **Slug & Domain Tests:**
   - Verify normalization (uppercase, spaces, special characters), reserved slug rejection (`official`, `admin`, `gym`, `api`), duplicate slug rejection (`409`), and separation of `Slug` vs. `OriginalDomain`.
2. **Public Availability Matrix:**
   - Published + Permitted Status → `200 OK` and renders customer content.
   - Unpublished + Permitted Status → `404 Not Found`.
   - Published + Non-Permitted/Restricted Status → `404 Not Found`.
   - Unknown slug → `404 Not Found` (confirm NO redirect to `/official`).
3. **Tenant Isolation Tests:**
   - Tenant A renders only Tenant A's content (even when empty — no fallback to Tenant B or official content).
   - Tenant A admin cannot access or modify Tenant B's admin endpoints (`403 Forbidden`).
4. **Official Site Regression Check:**
   - Verify `/official` and existing system routes still load and function identically.

## Common Mistakes to Avoid

- Redirecting unknown `/{slug}` paths to `/official` or `/`.
- Checking only `WebsiteProjectRequest.Status == "Completed"` without checking `IsPublished == true`.
- Falling back to global/unscoped content when a tenant has no sections or menus yet.
- Placing `:slug` before static routes in `app.routes.ts`, causing `/admin`, `/official`, or `/gym` to be captured as slugs.
- Overwriting `PrimaryDomain` / `DomainName` with the normalized slug.
- Enforcing `/{slug}/admin` isolation only in Angular guards without backend ownership checks.

## Security Considerations

- Treat every `slug` and `websiteId` route parameter as untrusted input; verify ownership against the authenticated user on the server for all write/admin operations.
- Return `404 Not Found` (not `403` with internal metadata) for unpublished or non-existent public slugs to avoid leaking unpublished tenant details.
- Never expose internal `WebsiteProjectRequest` fields (phone, address, budget, admin comments) in public website API responses.
