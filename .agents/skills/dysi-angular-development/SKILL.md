---
name: dysi-angular-development
description: >-
  Guides Angular 21 frontend development in the DySi repository, including standalone
  components, signals, services, routing, guards, resolvers, forms, PrimeNG UI, API
  integration, environment configuration, and Vitest builds/tests. Use when creating or
  modifying Angular code under Frontend/.
---

# DySi Angular Development

## Purpose

Provide consistent, project-specific procedures for building and maintaining the DySi Angular 21 frontend (`Frontend/`) using standalone components, Angular signals, RxJS, PrimeNG (Aura theme), and clean integration with both the ASP.NET Core Web API and Firebase services.

## When to Use This Skill

- Creating or updating Angular pages, feature modules, or reusable UI components.
- Adding or modifying routes, lazy-loaded components, route guards, or resolvers in `Frontend/src/app/app.routes.ts`.
- Integrating with `.NET API` endpoints via `HttpClient` or Firebase services via `@angular/fire`.
- Building reactive or template-driven forms, managing component/service state, or updating environment configs.
- Running Angular production builds or Vitest unit tests.

## Required Project Context

- **Framework & Tooling:** Angular `^21.2.0` (`@angular/build:application`), TypeScript `~5.9.2` (`strict: true`, `strictTemplates: true`), RxJS `~7.8.0`, Vitest `^4.0.8` + `jsdom` `^28.0.0`, Prettier `^3.8.1` (`printWidth: 100`, `singleQuote: true`).
- **UI Stack:** PrimeNG `^21.1.8` (`@primeng/themes` Aura preset configured in `Frontend/src/app/app.config.ts`), PrimeFlex `^4.0.0`, PrimeIcons `^7.0.0`, global theme tokens in `Frontend/src/styles.scss`.
- **Key Locations:**
  - App bootstrap & providers: `Frontend/src/app/app.config.ts`, `Frontend/src/app/app.ts`, `Frontend/src/app/app.html`
  - Routing: `Frontend/src/app/app.routes.ts`, `Frontend/src/app/gym/gym.routes.ts`
  - Core models: `Frontend/src/app/core/models/` (`website.models.ts`, `tenant.models.ts`, `website-project-request.models.ts`, `booking.models.ts`, `feedback.models.ts`, `product.models.ts`, `agent-config.models.ts`)
  - Core services: `Frontend/src/app/core/services/` (`website-project-request.service.ts`, `website-data.service.ts`, `tenant-resolver.service.ts`, `theme.service.ts`, `scroll.service.ts`, `notification.service.ts`, `image-validator.service.ts`)
  - Guards: `Frontend/src/app/core/guards/super-admin.guard.ts`
  - Shared components: `Frontend/src/app/shared/` (`dynamic-section/`, `confirm-dialog/`, `u2-assistant/`)
  - Environments: `Frontend/src/environments/environment.ts` and `Frontend/src/environments/environment.prod.ts`

## Step-by-Step Implementation Guidelines

1. **Inspect Existing Artifacts First:**
   - Check `Frontend/src/app/core/models/` and `Frontend/src/app/core/services/` for existing interfaces and API wrappers before adding new ones.
   - Check `Frontend/src/app/shared/` and `Frontend/src/app/components/` for reusable UI pieces.
2. **Design Components & State:**
   - Use **standalone components** (Angular 21 default) and modern control flow (`@if`, `@for` with `track`, `@switch`).
   - Prefer `signal()` and `computed()` for local UI state (matching `App`, `PublicSiteComponent`, and `ProjectRequirementsComponent`), and RxJS `Observable` / `firstValueFrom` for async HTTP and Firebase streams.
   - Use `inject()` for dependency injection in new services, guards, resolvers, and components.
3. **Wire Routing, Guards, and Resolvers:**
   - Lazy-load page components via `loadComponent` or feature route arrays via `loadChildren` in `Frontend/src/app/app.routes.ts`.
   - Use functional guards (`CanActivateFn`) and functional resolvers (`ResolveFn`), following `superAdminGuard`.
   - When adding routes, verify how `App` (`Frontend/src/app/app.ts`) determines `isLandingRoute` and `isAdminRoute` so headers/footers/landing sections do not render unexpectedly.
4. **Integrate with Backend APIs:**
   - Read the API base URL exclusively from `environment.apiBaseUrl` (never hardcode `localhost:5292` or Azure URLs in components/services).
   - Keep HTTP calls inside dedicated `@Injectable({ providedIn: 'root' })` services under `Frontend/src/app/core/services/` (following `WebsiteProjectRequestService`), typed with interfaces from `Frontend/src/app/core/models/`.
   - Handle loading, empty, success, and error states cleanly in the UI.
5. **Forms & Validation:**
   - Use Angular `ReactiveFormsModule` (preferred for complex/multi-field forms) or `FormsModule` with explicit client-side validation messages matching backend DTO constraints.
   - Disable submit actions while requests are in flight (`isSubmitting` / `isUpdating` signal) to prevent duplicate submissions.
6. **Responsive Styling & Theming:**
   - Reuse CSS custom properties from `Frontend/src/styles.scss` (`--bg`, `--surface`, `--text`, `--muted`, `--primary`, `--secondary`, `--border`, `--radius`) and PrimeFlex utilities.
   - Keep component styles scoped in component `.scss` files.

## Coding Standards

- Follow strict TypeScript (`strict: true`, `strictTemplates: true`); avoid `any` in new code.
- Format code according to `Frontend/.prettierrc` (`singleQuote: true`, `printWidth: 100`, Angular HTML parser).
- Unsubscribe from manual RxJS subscriptions in `ngOnDestroy()` (or use `takeUntilDestroyed()` / `async` pipe).
- Keep business logic and API orchestration in services, not in templates.
- Do not modify `angular.json` budgets or compiler strictness to hide build errors.

## Validation and Testing Steps

Run from `Frontend/`:

1. **Production build check:**
   ```powershell
   npm run build
   ```
   Confirm zero TypeScript or Angular template compilation errors and verify `environment.prod.ts` file replacement succeeds.
2. **Unit tests (Vitest):**
   ```powershell
   npm test
   ```
   Add or update `.spec.ts` files for new services, guards, resolvers, and non-trivial components.
3. **Manual route & responsive verification:**
   - Verify affected routes at desktop and mobile viewports.
   - Confirm no console errors, broken navigation links, or regressions in existing routes (`/`, `/services`, `/admin`, `/super-admin`, `/profile`, `/gym`).

## Common Mistakes to Avoid

- Hardcoding `http://localhost:5292` or the Azure App Service URL instead of using `environment.apiBaseUrl`.
- Adding a new route to `app.routes.ts` without checking `App.ngOnInit()`'s `isLandingRoute` / `isAdminRoute` checks in `Frontend/src/app/app.ts`.
- Creating duplicate DTO/model interfaces inside page components instead of `Frontend/src/app/core/models/`.
- Relying on Angular route guards alone for security instead of enforcing authorization on the .NET API / Firestore rules.
- Leaving unsubscribed RxJS subscriptions that leak memory across route transitions.

## Security Considerations

- Never store secrets, private API keys, or admin bypass credentials in `environment.ts` or `environment.prod.ts` (everything in Angular bundles is public to the browser).
- Sanitize or avoid `[innerHTML]` with untrusted user content; rely on Angular's built-in template escaping.
- Always treat client-side validation and route guards as UX helpers, never as the sole security boundary.
