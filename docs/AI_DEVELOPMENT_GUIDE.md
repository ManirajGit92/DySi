# DySi AI Development Guide

This guide explains how the DySi AI agent framework works, how to use the reusable skills in `.agents/skills/`, how to add new skills, and how AI coding agents should approach every feature request safely.

---

## 1. How the Agent Instructions Work

DySi uses a two-layer customization setup discovered automatically by AI coding agents working in this repository:

1. **`AGENTS.md` (Always-On Project Rules):**
   - Located at the repository root (`AGENTS.md`).
   - Provides the project overview, verified technology stack, architecture rules, multi-tenant website rules, and the mandatory 8-step development workflow.
   - Every AI agent session in this repository must follow `AGENTS.md`.
2. **`.agents/skills/<skill-name>/SKILL.md` (On-Demand Domain Skills):**
   - Modular, task-specific runbooks using progressive disclosure.
   - Each skill contains YAML frontmatter (`name`, `description`) so the agent sees what skills are available and loads the full `SKILL.md` only when relevant to the current task.
3. **`docs/ARCHITECTURE.md` (Verified System Reference):**
   - Documents the actual discovered repository architecture, routes, APIs, entities, Firebase collections, deployment setup, and known gaps/incomplete areas.

---

## 2. Skill Catalog & When to Use Each Skill

| # | Skill Name | Location | What It Does | When to Use |
| :- | :--- | :--- | :--- | :--- |
| 1 | **DySi Angular Development** | `.agents/skills/dysi-angular-development/SKILL.md` | Standards for Angular 21 standalone components, signals, services, routing, guards, resolvers, forms, API integration, and Vitest builds/tests. | Any frontend feature, bug fix, route, form, or Angular service change under `Frontend/`. |
| 2 | **DySi .NET API Development** | `.agents/skills/dysi-dotnet-api-development/SKILL.md` | Standards for ASP.NET Core (.NET 10) controllers, service layering, DTOs, validation, DI, error handling, logging, and API verification. | Any REST endpoint, controller, DTO, service, or middleware change under `Backend/Dotnet/`. |
| 3 | **DySi SQL Server and EF Core** | `.agents/skills/dysi-sql-server-ef-core/SKILL.md` | Standards for EF Core 10 entities, relationships, Fluent API config, unique indexes, constraints, safe migrations, and query performance. | Any entity, `AppDbContext`, index, or migration change under `Backend/Dotnet/`. |
| 4 | **DySi Multi-Tenant Website Management** | `.agents/skills/dysi-multi-tenant-website-management/SKILL.md` | Rules for normalized unique slugs, separate original domain storage, dual-gate publishing, strict 404s, tenant isolation, `/official`, and `/{slug}/*` routing. | Any multi-tenant website, slug/domain, publishing, dynamic routing, or `/{slug}/admin` task. |
| 5 | **DySi Authentication and Security** | `.agents/skills/dysi-authentication-security/SKILL.md` | Standards for backend auth/RBAC enforcement, tenant ownership checks, IDOR prevention, input validation, Firestore rules, and secret hygiene. | Any login, role, guard, `[Authorize]`, ownership check, or security hardening task. |
| 6 | **DySi Azure Deployment and Configuration** | `.agents/skills/dysi-azure-deployment-config/SKILL.md` | Procedures for Azure App Service (`dysi-web-app`), Azure SQL, CORS, environment configs, GitHub Actions OIDC, diagnostics, and rollbacks. | Any CI/CD, Azure config, CORS, environment file, or deployment troubleshooting task. |
| 7 | **DySi Testing and Code Review** | `.agents/skills/dysi-testing-code-review/SKILL.md` | Verification checklists for Angular/Vitest, .NET Release builds, API tests, DB migration checks, tenant isolation tests, and security/code review. | After implementing changes (Step 5 & 6 of workflow) or when reviewing PRs/branches. |
| 8 | **DySi UI/UX Design** | `.agents/skills/dysi-ui-ux-design/SKILL.md` | Guidelines for PrimeNG (Aura), PrimeFlex, SCSS tokens, responsive layouts, accessibility, and loading/empty/success/error/404 states. | Any UI component, dashboard, customer template, or responsive/a11y enhancement. |

> **Tip:** Many full-stack tasks combine multiple skills — for example, adding a customer website publishing feature uses **SQL Server & EF Core**, **.NET API Development**, **Multi-Tenant Website Management**, **Authentication & Security**, **Angular Development**, and **Testing & Code Review**.

---

## 3. How an AI Agent Should Approach a New Feature

Every feature or change request must follow the 8-step workflow defined in `AGENTS.md`:

1. **Inspect first:** Read the relevant existing Angular files, `.NET` controllers/DTOs/entities, `AppDbContext`, `docs/ARCHITECTURE.md`, and load matching `SKILL.md` files.
2. **Propose before coding:** Explain the concise design, how it fits existing architecture, and how it satisfies multi-tenant/security rules.
3. **List impact upfront:** Explicitly name every file, route, API endpoint, and database object (table, column, index, migration) expected to change.
4. **Implement only what is approved:** Keep scope tight. Do not bundle unrelated refactors or extra features.
5. **Build and validate:** Run `npm run build` / `npm test` (Frontend) and `dotnet build --configuration Release` / `dotnet test` (Backend) as applicable.
6. **Check for regressions:** Verify `/official`, existing system routes, API backward compatibility, and tenant isolation (including 404 behavior for unknown/unpublished slugs).
7. **Report clearly:** Summarize modified files, changes made, commands/tests executed, and any remaining issues or follow-ups.
8. **Wait for confirmation:** Pause for developer approval before starting the next requirement.

---

## 4. How to Add a New Skill

When a recurring workflow or specialized domain emerges (e.g., template engine authoring, payment gateway integration, automated E2E testing):

1. Create a lowercase, hyphenated directory under `.agents/skills/`:
   ```text
   .agents/skills/<new-skill-name>/
   └── SKILL.md
   ```
   Optionally add `references/`, `examples/`, or `scripts/` subdirectories if the skill needs bulky reference docs or helper scripts.
2. Start `SKILL.md` with required YAML frontmatter:
   ```markdown
   ---
   name: <new-skill-name>
   description: >-
     Third-person summary of what the skill does and when the agent should load it.
   ---
   ```
3. Include the standard DySi skill sections:
   - Purpose
   - When to Use This Skill
   - Required Project Context (grounded in real repository paths)
   - Step-by-Step Implementation Guidelines
   - Coding Standards
   - Validation and Testing Steps
   - Common Mistakes to Avoid
   - Security Considerations (where applicable)
4. Register the new skill in the skill tables in both `AGENTS.md` and `docs/AI_DEVELOPMENT_GUIDE.md`.

---

## 5. How to Maintain Project Documentation

Documentation stays useful only when it reflects the actual repository:

- **Update `docs/ARCHITECTURE.md` whenever:**
  - New EF Core entities, tables, or migrations are added.
  - New ASP.NET Core controllers, authentication middleware, or service layers are introduced.
  - Angular routing changes (especially when `/official` and `/{slug}/*` are wired in `app.routes.ts`).
  - Deployment targets, CORS policies, or GitHub Actions workflows change.
- **Update `AGENTS.md` and affected `SKILL.md` files whenever:**
  - Core versions are upgraded (e.g., Angular, .NET, EF Core, PrimeNG).
  - Architectural conventions change (e.g., introducing a backend test project, JWT auth, or new shared UI components).
- **Never commit secrets to docs:** Always reference configuration keys (e.g., `ConnectionStrings:DefaultConnection`, `BREVO_API_KEY`) rather than real values.
- **Legacy starter docs note:** `Frontend/README.md`, `Frontend/QUICK_START.md`, and `Frontend/SETUP_GUIDE.md` are from the original `firestore-crud` starter template; treat `AGENTS.md` and `docs/ARCHITECTURE.md` as the current source of truth for DySi.
