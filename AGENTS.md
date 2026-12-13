# DySi — Project AI Agent Instructions (`AGENTS.md`)

This file is the authoritative instruction set for AI coding agents working on the **DySi** repository. Follow these rules strictly alongside the specialized skills in `.agents/skills/` and the architecture reference in `docs/ARCHITECTURE.md`.

---

## 1. Project Overview

**DySi** is a multi-customer website-builder platform hosted through a shared application:

- Customers submit website business requirements (contact details, business type, preferred primary/alternative domains, budget, timeline, description) and select website templates.
- Platform administrators (Super Admins) review, assign, comment on, and track website project requests through their lifecycle (`New`, `Under Review`, `In Progress`, `Completed`).
- Multiple customer websites are hosted through the shared DySi Angular application and managed via customer-scoped content, theming, and administration areas.
- Each customer website and its administrative data must be strictly isolated from all other customers and from the DySi official site.

---

## 2. Technology Stack (Repository Source of Truth)

| Layer | Technologies & Versions Discovered | Location |
| :--- | :--- | :--- |
| **Frontend** | Angular `^21.2.0` (standalone components, signals, `@angular/build` application builder), TypeScript `~5.9.2`, RxJS `~7.8.0` | `Frontend/` |
| **UI & Styling** | PrimeNG `^21.1.8`, `@primeng/themes` `^21.0.4` (Aura preset), PrimeFlex `^4.0.0`, PrimeIcons `^7.0.0`, SCSS with CSS custom properties | `Frontend/src/` |
| **Frontend Testing** | Vitest `^4.0.8`, `jsdom` `^28.0.0`, `@angular/build:unit-test`, Prettier `^3.8.1` | `Frontend/vitest.config.ts` |
| **Backend API** | ASP.NET Core Web API on `.NET 10` (`net10.0`), C# (`Nullable` & `ImplicitUsings` enabled), Swashbuckle.AspNetCore `11.0.1` | `Backend/Dotnet/` |
| **Database & ORM** | SQL Server / Azure SQL via Entity Framework Core `10.0.3` (`Microsoft.EntityFrameworkCore.SqlServer`, `Design`, `Tools`) | `Backend/Dotnet/Data/`, `Migrations/` |
| **Firebase Services** | Firebase `^11.8.0`, `@angular/fire` `^20.0.1` (Auth, Firestore, Storage, Hosting site `dysi`, Cloud Functions v2 for booking notifications) | `Frontend/firebase.json`, `Frontend/firestore.rules` |
| **Cloud & CI/CD** | Azure App Service (`dysi-web-app`) deployed via GitHub Actions with OIDC (`azure/login@v2`, `azure/webapps-deploy@v3`); Firebase Hosting for Angular SPA | `.github/workflows/deploy-dysi-api.yml` |

> **Current Hybrid Architecture Note:** DySi currently uses **ASP.NET Core + SQL Server** for `Websites` and `WebsiteProjectRequests` (with alternative domains and comments), and **Firebase (Auth, Firestore, Storage)** for user authentication, RBAC collections, dynamic CMS sections/menus/themes, bookings, and feedback. Always inspect `docs/ARCHITECTURE.md` and the live codebase before deciding where new data or logic belongs.

---

## 3. Architecture Rules

1. **Follow the existing architecture:** Inspect the repository before proposing changes. Do not introduce unnecessary frameworks, state libraries, or architectural rewrites.
2. **Reuse before creating:** Reuse existing standalone components, core services (`WebsiteDataService`, `TenantResolverService`, `WebsiteProjectRequestService`, `ThemeService`, `ScrollService`), models, DTOs, and EF Core entities (`Website`, `WebsiteProjectRequest`, `WebsiteProjectAlternativeDomain`, `WebsiteProjectComment`) wherever possible.
3. **Avoid unnecessary duplication:** Keep shared UI components in `Frontend/src/app/shared/`, shared models/services/guards in `Frontend/src/app/core/`, and backend DTOs/models/services cleanly organized under `Backend/Dotnet/`.
4. **Separate responsibilities:**
   - **Frontend (Angular):** Presentation, routing, reactive/template forms, client-side validation, UX states, and API/Firebase integration.
   - **Backend (.NET API):** Business rules, tenant resolution/isolation, server-side validation, authentication/authorization enforcement, and orchestration.
   - **Database (SQL Server / EF Core):** Schema integrity, relationships, constraints, unique indexes, and migrations.
5. **Environment-specific configuration:** Use `Frontend/src/environments/environment.ts` and `environment.prod.ts` for frontend endpoints, and `appsettings.json`, .NET User Secrets, and Azure App Service Configuration for backend settings.
6. **Keep secrets out of source control:** Never commit connection strings, API keys, JWT signing keys, Brevo keys, or credentials into code, config files, migrations, or documentation.
7. **Maintain backward compatibility:** Do not break existing routes, API contracts, Firestore collections, or SQL Server tables/data unless explicitly approved.

---

## 4. Multi-Tenant Website Rules

### Target URL Structure
The intended route structure for the shared DySi application is:

- `/official` — Existing DySi official website. **Preserve it.**
- `/{slug}` — Customer website home page.
- `/{slug}/about` — Customer about page.
- `/{slug}/services` — Customer services page.
- `/{slug}/contact` — Customer contact page.
- `/{slug}/admin` — Customer administration area.

> **Current State Caution:** As of the latest repository inspection, `app.routes.ts` does not yet wire `/official` or `/{slug}/*` routes (the official landing page currently renders at `/` in `App`, and `PublicSiteComponent` is not yet registered in `app.routes.ts`). Any transition to this target routing must preserve `/official` and existing system routes (`/admin`, `/super-admin`, `/services`, `/bookTicket`, `/add-feedback`, `/profile`, `/gym`, `/test`) safely.

### Slug & Domain Rules
- **Unique & normalized slugs:** Customer website slugs must be lowercase, URL-safe (`a-z`, `0-9`, hyphens), non-reserved (never colliding with system routes like `official`, `admin`, `super-admin`, `api`, `assets`, `services`, `gym`, etc.), and enforced as unique at the database level (unique index).
- **Separate domains and slugs:** Store original/custom domains (e.g., `PrimaryDomain`, `DomainName`) and website slugs in **separate** fields/columns. Never overload a domain column as a slug or overwrite an original domain when generating a slug.

### Public Availability & 404 Rules
- **Dual-gate public access:** A customer website is publicly accessible **only** when **both**:
  1. The website is explicitly **published** (e.g., `IsPublished == true`), **AND**
  2. The associated project/website has a **permitted status** (e.g., approved/active/completed per business rules, not restricted/draft/unpublished).
  - **Never rely on project status alone**; always verify publication state as well.
- **Strict 404 for unknown slugs:** Unknown, unpublished, or ineligible customer slugs **must return a proper 404 response/view**. **Never redirect unknown customer slugs to `/official` or fall back to another tenant's content.**

### Tenant Isolation & Backend Enforcement
- **Backend authorization is mandatory:** Enforce tenant ownership, role permissions, and publication checks on the ASP.NET Core backend (and Firestore security rules where Firestore is used) — **never rely solely on Angular route guards or UI hiding**.
- **No cross-tenant fallback:** Never fall back to unscoped/global queries when a tenant has no records (note: existing `WebsiteDataService` fallback behavior must not be replicated in new multi-tenant code and should be removed when refactoring tenant CMS isolation).

---

## 5. Development Workflow (Mandatory for Every Requirement)

For **every** new requirement or change request, follow this exact sequence:

1. **Inspect** the existing implementation across frontend, backend, database, and configuration.
2. **Explain** the proposed approach concisely before making edits.
3. **Identify** all files, routes, API endpoints, and database objects (tables, columns, indexes, migrations) that may change.
4. **Implement only the approved requirement.** Do not bundle unrelated refactors or extra features.
5. **Build and validate** the affected applications (`ng build`, `ng test`, `dotnet build`, etc.).
6. **Check for regressions** across existing official site pages, admin/super-admin flows, API contracts, and multi-tenant isolation.
7. **Report** modified files, summary of changes, validation/test results, and any remaining issues or follow-ups.
8. **Wait for user confirmation** before moving to the next requirement.

> **Strict Rule:** Never implement multiple unrelated requirements without explicit user approval.

---

## 6. Available Project Skills & Documentation

Load the relevant skill from `.agents/skills/` before implementing tasks in its domain:

| Skill | Directory | Use When |
| :--- | :--- | :--- |
| **DySi Angular Development** | `.agents/skills/dysi-angular-development/SKILL.md` | Building/updating Angular 21 components, services, routing, guards, forms, or builds |
| **DySi .NET API Development** | `.agents/skills/dysi-dotnet-api-development/SKILL.md` | Building/updating ASP.NET Core controllers, services, DTOs, validation, or middleware |
| **DySi SQL Server and EF Core** | `.agents/skills/dysi-sql-server-ef-core/SKILL.md` | Designing entities, relationships, indexes, constraints, or EF Core migrations |
| **DySi Multi-Tenant Website Management** | `.agents/skills/dysi-multi-tenant-website-management/SKILL.md` | Implementing slugs, domains, tenant isolation, dynamic routing, publishing, or `/{slug}/admin` |
| **DySi Authentication and Security** | `.agents/skills/dysi-authentication-security/SKILL.md` | Implementing auth, RBAC, tenant ownership checks, input validation, or secret handling |
| **DySi Azure Deployment and Configuration** | `.agents/skills/dysi-azure-deployment-config/SKILL.md` | Configuring Azure App Service, Azure SQL, CORS, GitHub Actions, or production diagnostics |
| **DySi Testing and Code Review** | `.agents/skills/dysi-testing-code-review/SKILL.md` | Running Angular/Vitest and .NET checks, verifying tenant isolation, or reviewing changes |
| **DySi UI/UX Design** | `.agents/skills/dysi-ui-ux-design/SKILL.md` | Designing responsive PrimeNG/SCSS UIs, accessibility, and loading/empty/error states |

Additional project documentation:
- `docs/ARCHITECTURE.md` — Verified current repository architecture, data models, routes, and known gaps.
- `docs/AI_DEVELOPMENT_GUIDE.md` — Guide to using `AGENTS.md`, skills, and maintaining documentation.
