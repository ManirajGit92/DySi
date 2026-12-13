# DySi Project Architecture (Verified Repository Findings)

This document describes the **actual current architecture** of the DySi repository based strictly on inspecting the codebase. Unknown or incomplete areas are explicitly called out rather than assumed.

---

## 1. Repository Structure

```text
DysiApp/
├── .github/workflows/
│   └── deploy-dysi-api.yml          # GitHub Actions CI/CD for .NET API -> Azure App Service
├── .agents/skills/                  # Project-specific AI development skills
├── docs/                            # Project architecture & AI development guides
├── AGENTS.md                        # Root AI agent instructions
├── Backend/Dotnet/                  # ASP.NET Core (.NET 10) Web API + EF Core SQL Server
│   ├── Controllers/                 # WebsitesController, WebsiteProjectRequestsController
│   ├── Data/                        # AppDbContext
│   ├── DTOs/                        # CreateWebsiteProjectRequestDto, ProjectRequestAdminDtos
│   ├── Migrations/                  # 3 EF Core migrations + AppDbContextModelSnapshot
│   ├── Models/                      # Website, WebsiteProjectRequest, AlternativeDomain, Comment
│   ├── Properties/launchSettings.json
│   ├── Program.cs
│   ├── Dysi.Api.csproj
│   └── appsettings.json
└── Frontend/                        # Angular 21 standalone SPA + Firebase config/rules/functions
    ├── src/
    │   ├── app/
    │   │   ├── components/          # header, footer, home, about, services, team, contact, feedback
    │   │   ├── core/
    │   │   │   ├── guards/          # super-admin.guard.ts
    │   │   │   ├── models/          # website, tenant, website-project-request, booking, feedback, product, agent-config
    │   │   │   └── services/        # website-data, tenant-resolver, website-project-request, theme, scroll, etc.
    │   │   ├── gym/                 # Lazy-loaded /gym feature module (pages, components, models, mock services)
    │   │   ├── pages/               # admin, super-admin, public-site, profile, booking, services-page, feedback, auth pages, test
    │   │   ├── shared/              # dynamic-section, confirm-dialog, u2-assistant
    │   │   ├── app.config.ts
    │   │   ├── app.routes.ts
    │   │   └── app.ts / app.html
    │   ├── environments/            # environment.ts, environment.prod.ts
    │   └── styles.scss              # Global CSS custom properties, light/dark themes, PrimeIcons/PrimeFlex
    ├── functions/lib/index.js       # Compiled Firebase Cloud Function (sendBookingNotification)
    ├── firebase.json / .firebaserc
    ├── firestore.rules
    ├── angular.json / package.json / tsconfig.json / vitest.config.ts
    └── README.md / QUICK_START.md / SETUP_GUIDE.md (legacy starter docs)
```

---

## 2. Frontend Architecture (`Frontend/`)

### Stack & Build
- **Angular:** `^21.2.0` (`@angular/build:application` builder, standalone components, signals).
- **Language & Compiler:** TypeScript `~5.9.2` with `strict: true` and `strictTemplates: true`.
- **UI Framework:** PrimeNG `^21.1.8` (`@primeng/themes` `^21.0.4` Aura preset, `darkModeSelector: false`), PrimeFlex `^4.0.0`, PrimeIcons `^7.0.0`, SCSS with CSS variables in `Frontend/src/styles.scss`.
- **Firebase SDK:** `firebase` `^11.8.0`, `@angular/fire` `^20.0.1` (Auth, Firestore, Storage).
- **Utilities:** `rxjs` `~7.8.0`, `xlsx` `^0.18.5`.
- **Testing & Formatting:** Vitest `^4.0.8` + `jsdom` `^28.0.0` (`@angular/build:unit-test`), Prettier `^3.8.1`.
- **Project Name:** Currently named `firestore-crud` in `package.json` and `angular.json`; builds to `dist/firestore-crud/browser`.

### Current Routing (`Frontend/src/app/app.routes.ts`)
| Route | Component / Module | Guard | Notes |
| :--- | :--- | :--- | :--- |
| `/` (implicit) | Rendered directly by `App` (`app.html`) | None | Renders `HeaderComponent`, `DynamicSectionComponent` loop, and `FooterComponent` when `isLandingRoute()` is true. |
| `/services` | `ServicesPageComponent` | None | Lazy-loaded |
| `/bookTicket` | `BookingPageComponent` | None | Lazy-loaded |
| `/admin` | `AdminComponent` | None (auth checked in component/service) | Lazy-loaded |
| `/super-admin` | `SuperAdminComponent` | `superAdminGuard` | Includes `ProjectRequirementsComponent` tab |
| `/test` | `TestComponent` | None | Firestore explorer utility |
| `/add-feedback` | `FeedbackSubmissionComponent` | None | Lazy-loaded |
| `/profile` | `MyProfileComponent` | None | Submits project requirements to `.NET API` |
| `/gym/*` | `GYM_ROUTES` (`GymLayoutComponent` + 13 child pages) | None | Lazy-loaded fitness portal using local/mock services |

**Unwired Existing Page Components:**
The following components exist under `Frontend/src/app/pages/` but are **not currently registered** in `app.routes.ts`:
- `public-site/` (`PublicSiteComponent`)
- `register/`
- `forgot-password/`
- `change-password/`
- `settings/`

### Key Core Services
- `WebsiteProjectRequestService`: Angular `HttpClient` wrapper calling `${environment.apiBaseUrl}/WebsiteProjectRequests` (`create`, `getAll`, `getById`, `updateStatus`, `assignProject`, `addComment`).
- `WebsiteDataService`: Central Firebase service managing Firebase Auth, Firestore RBAC collections, tenant registration (`registerTenantAndSite`), default site seeding (`seedDefaultWebsiteForUser`), and reactive CMS streams (`menus$`, `sections$`, `themeSettings$`, `footerSettings$`, `headerSettings$`).
- `TenantResolverService`: Normalizes and validates subdomains/domains, maintains `RESERVED_ROUTES`, and resolves tenants from Firestore `sites` collection.
- `ThemeService`, `ScrollService`, `NotificationService`, `ImageValidatorService`, `FeedbackService`, `CartService`, `AgentConfigService`, `FirestoreService`.

### Existing Dynamic Website Rendering
- `DynamicSectionComponent` (`Frontend/src/app/shared/dynamic-section/`) renders CMS `WebsiteSection` objects supporting `layoutType` values: `hero` (with PrimeNG Carousel slides), `about`, `services`, `team`, `testimonials`, `contact`, `faq`, `gallery`, and `default`.
- `PublicSiteComponent` (`Frontend/src/app/pages/public-site/`) resolves a tenant via `TenantResolverService`, handles `siteNotFound` and `isSiteRestricted` states, and renders `HeaderComponent`, `DynamicSectionComponent`, and `FooterComponent`.

---

## 3. Backend Architecture (`Backend/Dotnet/`)

### Stack & Runtime
- **Framework:** ASP.NET Core Web API on `.NET 10` (`net10.0`), C# (`Nullable` & `ImplicitUsings` enabled).
- **ORM:** Entity Framework Core `10.0.3` (`Microsoft.EntityFrameworkCore.SqlServer`, `Design`, `Tools`).
- **API Docs:** Swashbuckle.AspNetCore `11.0.1` (`UseSwagger()` and `UseSwaggerUI()` currently enabled in all environments).
- **Local URLs (`launchSettings.json`):** `http://localhost:5292`, `https://localhost:7076`.
- **CORS (`Program.cs`):** Policy `"AngularPolicy"` allows `http://localhost:4200` and `https://dysi.web.app`, any header, any method.
- **SQL Resilience:** `UseSqlServer(..., sqlOptions => sqlOptions.EnableRetryOnFailure())` reading `ConnectionStrings:DefaultConnection`.

### Current Endpoints
| Controller | Route | Methods | Notes |
| :--- | :--- | :--- | :--- |
| `WebsitesController` | `api/websites` | `GET`, `POST`, `GET /{id}` | Injects `AppDbContext` directly; `POST` binds `Website` entity directly; no `[Authorize]`. |
| `WebsiteProjectRequestsController` | `api/WebsiteProjectRequests` | `POST`, `GET`, `GET /{id:int}`, `PATCH /{id:int}/status`, `PATCH /{id:int}/assign`, `POST /{id:int}/comments` | Uses DTOs (`CreateWebsiteProjectRequestDto`, `UpdateProjectStatusDto`, `AssignProjectDto`, `AddProjectCommentDto`); validates status against `New`, `Under Review`, `In Progress`, `Completed`; no `[Authorize]`. |

---

## 4. Database Architecture (SQL Server & Firestore)

### SQL Server Tables (`AppDbContext` / EF Core Migrations)
1. **`Websites`**: `Id` (PK, identity), `BusinessName`, `BusinessType`, `TemplateName`, `PrimaryColor`, `DomainName`, `IsPublished` (`bit`), `CreatedAt` (`datetime2`).
2. **`WebsiteProjectRequests`**: `Id` (PK, identity), `FullName` (150), `EmailAddress` (200), `PhoneNumber` (20), `ContactAddress`, `BusinessType` (100), `PrimaryDomain` (255), `ExpectedCompletionDate`, `ProjectBudget` (`decimal(18,2)`), `ProjectDescription`, `Status` (50, default `"New"`), `AssignedTo` (150), `CreatedAt`, `UpdatedAt`.
3. **`AlternativeDomains`**: `Id` (PK, identity), `ProjectRequestId` (FK → `WebsiteProjectRequests.Id`, Cascade), `DomainName` (255). Indexed on `ProjectRequestId`.
4. **`WebsiteProjectComments`**: `Id` (PK, identity), `ProjectRequestId` (FK → `WebsiteProjectRequests.Id`, Cascade), `AuthorName` (150), `AuthorEmail` (200), `CommentText`, `CreatedAt`. Indexed on `ProjectRequestId`.

**Applied/Tracked Migrations:**
- `20261130071655_InitialCreate`
- `20261130133332_CreateWebsiteProjectTables`
- `20261130144521_AddProjectRequestAdminFields`

### Firestore Collections (`Frontend/firestore.rules` & `WebsiteDataService`)
- **Auth/RBAC:** `users`, `admins`, `super_admin`, `restricted_users`, `allowed_users`, `admin_sections_permissions`, `access_control`, `admin_preferences`.
- **CMS / Tenant Config:** `sites`, `menus`, `sections`, `themeSettings`, `footerSettings`, `headerSettings`.
- **Other Modules:** `products`, `bookings`, `default_booking_info`, `notifications`, `occupied_seats`, `seat_holds`, `booking_settings`, `feedback_questions`, `feedback_responses`.

---

## 5. Deployment & CI/CD

- **Backend (Azure App Service):** `.github/workflows/deploy-dysi-api.yml` builds and publishes `Backend/Dotnet/Dysi.Api.csproj` on push to `main` (or `workflow_dispatch`) using `.NET 10.0.x`, authenticates to Azure via GitHub OIDC (`azure/login@v2`), and deploys to Azure Web App `dysi-web-app` (`azure/webapps-deploy@v3`).
- **Frontend (Firebase Hosting):** `Frontend/firebase.json` configures Hosting site `dysi` (`https://dysi.web.app`) serving `dist/firestore-crud/browser` with SPA rewrite `** -> /index.html`. No GitHub Actions workflow for frontend deployment was found in `.github/workflows/`.
- **Firebase Cloud Functions:** Compiled output exists at `Frontend/functions/lib/index.js` (`sendBookingNotification` using Firebase secret `BREVO_API_KEY`). Source TypeScript files (`functions/src/`) are not tracked in git.

---

## 6. Known Gaps, Incomplete Areas & Risks (Do Not Assume)

The following gaps were identified directly from the repository and must be considered during future feature planning:

1. **Target Multi-Tenant Routes Not Yet Wired:** `/official`, `/{slug}`, `/{slug}/about`, `/{slug}/services`, `/{slug}/contact`, `/{slug}/admin`, and a dedicated 404 route are not yet configured in `Frontend/src/app/app.routes.ts`. `PublicSiteComponent` exists but is unused in routing.
2. **Backend Authentication & Authorization Not Yet Configured:** `Backend/Dotnet/Program.cs` has no `AddAuthentication()` / JWT / Firebase token validation, and neither controller uses `[Authorize]`. Admin endpoints (`WebsiteProjectRequests`, `Websites`) are currently publicly reachable at the API layer.
3. **Backend Multi-Tenant Schema Incomplete:** `Website` entity lacks normalized `Slug` (and unique index), `OwnerId`/tenant ownership mapping, explicit link to `WebsiteProjectRequest`, and bounded column lengths (`nvarchar(max)` is used on string columns).
4. **Hybrid Data Split (SQL Server vs. Firestore):** `Websites` and `WebsiteProjectRequests` live in SQL Server, while `sites`, CMS `sections`/`menus`/settings, and user roles live in Firestore. Whether customer CMS content will remain in Firestore or migrate to SQL Server is not yet decided in code.
5. **Firestore Fallback Isolation Risk:** `WebsiteDataService` currently falls back to unscoped collection queries (`menus`, `sections`, `themeSettings`, `footerSettings`, `headerSettings`) when a tenant `ownerUid` returns 0 documents. This risks leaking non-tenant content and must be fixed when implementing strict tenant isolation.
6. **Firestore Rules Coverage:** `Frontend/firestore.rules` does not currently include an explicit `match /sites/{document}` rule block, and uses a hardcoded super-admin email alongside the `super_admin` collection.
7. **No Backend Service Layer or Test Project:** Controllers inject `AppDbContext` directly, and no `.NET` unit/integration test project exists yet.
8. **Frontend Deployment & Cloud Functions Source:** No GitHub Actions workflow exists for deploying `Frontend/` to Firebase Hosting, and `Frontend/functions/` only contains compiled `lib/index.js` (no `src/` or `package.json` tracked).
9. **Swagger & Environment Hygiene:** `UseSwagger()` is enabled unconditionally in `Program.cs`. `Frontend/src/environments/environment*.ts` contains a placeholder `brevo.apiKey` field (real email sending should remain server-side / in Cloud Functions).
10. **Website Template Catalog:** `Website.TemplateName` exists as a string in SQL Server, but no dedicated template registry or multi-template renderer exists yet beyond `DynamicSectionComponent` layouts and the `/gym` module.
