---
name: dysi-sql-server-ef-core
description: >-
  Guides SQL Server database design and Entity Framework Core 10 changes in
  Backend/Dotnet/, including entity modeling, relationships, migrations, indexes,
  constraints, query performance, and existing data preservation. Use when modifying
  Models/, Data/AppDbContext.cs, or Migrations/.
---

# DySi SQL Server and EF Core

## Purpose

Ensure all SQL Server schema changes, Entity Framework Core models, relationships, indexes, and migrations in `Backend/Dotnet/` are safe, performant, well-constrained, and preserve existing production data.

## When to Use This Skill

- Adding or modifying EF Core entities in `Backend/Dotnet/Models/`.
- Updating `Backend/Dotnet/Data/AppDbContext.cs` (`DbSet`, Fluent API `OnModelCreating` configurations).
- Creating, reviewing, or applying EF Core migrations in `Backend/Dotnet/Migrations/`.
- Adding unique indexes, foreign keys, check constraints, or optimizing SQL Server queries.

## Required Project Context

- **ORM & Provider:** Entity Framework Core `10.0.3` with `Microsoft.EntityFrameworkCore.SqlServer` (`EnableRetryOnFailure()` configured in `Program.cs` for Azure SQL transient fault resilience).
- **DbContext:** `Backend/Dotnet/Data/AppDbContext.cs`
- **Current Tables (per `Migrations/AppDbContextModelSnapshot.cs`):**
  1. `Websites` (`Website`: `Id`, `BusinessName`, `BusinessType`, `TemplateName`, `PrimaryColor`, `DomainName`, `IsPublished`, `CreatedAt`) — note: string columns are currently `nvarchar(max)` with no unique indexes yet.
  2. `WebsiteProjectRequests` (`WebsiteProjectRequest`: `Id`, `FullName`, `EmailAddress`, `PhoneNumber`, `ContactAddress`, `BusinessType`, `PrimaryDomain`, `ExpectedCompletionDate`, `ProjectBudget` `decimal(18,2)`, `ProjectDescription`, `Status` default `"New"`, `AssignedTo`, `CreatedAt`, `UpdatedAt`).
  3. `AlternativeDomains` (`WebsiteProjectAlternativeDomain`: `Id`, `ProjectRequestId` FK → `WebsiteProjectRequests.Id` cascade, `DomainName`).
  4. `WebsiteProjectComments` (`WebsiteProjectComment`: `Id`, `ProjectRequestId` FK → `WebsiteProjectRequests.Id` cascade, `AuthorName`, `AuthorEmail`, `CommentText`, `CreatedAt`).
- **Existing Migrations:**
  - `20261130071655_InitialCreate`
  - `20261130133332_CreateWebsiteProjectTables`
  - `20261130144521_AddProjectRequestAdminFields`

## Step-by-Step Implementation Guidelines

1. **Inspect Current Schema First:**
   - Read `Backend/Dotnet/Data/AppDbContext.cs` and `Backend/Dotnet/Migrations/AppDbContextModelSnapshot.cs` before designing changes.
2. **Design Entities & Relationships Cleanly:**
   - Define explicit column lengths (`[MaxLength]` or Fluent API `.HasMaxLength(...)`) for indexed or bounded strings (`Slug`, `DomainName`, `Status`, `EmailAddress`, `OwnerId`); avoid `nvarchar(max)` on keys or indexed columns (SQL Server cannot index `nvarchar(max)`).
   - Specify precision for all decimal columns (e.g., `.HasColumnType("decimal(18,2)")` or `.HasPrecision(18, 2)`).
   - Configure foreign keys and delete behaviors explicitly in `OnModelCreating` (prefer `DeleteBehavior.Restrict` when deleting a parent should not silently wipe child/tenant records; use `Cascade` only for strictly owned child rows like comments/alternative domains).
   - Keep original/custom domains and normalized website slugs in **separate columns**.
3. **Add Indexes & Uniqueness Constraints:**
   - Enforce uniqueness at the database level, not just in C# code (e.g., unique index on normalized `Slug`, filtered unique index on non-null normalized custom domain).
   - Add non-clustered indexes for common query filters/sorts (e.g., `(Slug, IsPublished)`, `Status`, `CreatedAt`, `OwnerId`).
4. **Create Safe, Data-Preserving Migrations:**
   - Never edit or delete already-applied migration files. Always add a new migration:
     ```powershell
     dotnet ef migrations add <DescriptiveMigrationName> --project Backend/Dotnet/Dysi.Api.csproj
     ```
   - Review the generated `Up()` and `Down()` methods carefully before applying.
   - When adding a `NOT NULL` column to an existing table with data, either add it as nullable first, backfill existing rows, and then alter to `NOT NULL`, OR provide a safe `defaultValue` / `defaultValueSql`.
   - When adding a unique index to an existing table, ensure existing rows have valid unique values (or use a filtered index `WHERE [Col] IS NOT NULL`) so deployment does not fail.
5. **Optimize Queries:**
   - Use `.AsNoTracking()` for read-only queries.
   - Project directly into response DTOs using `.Select(...)` instead of loading entire entity graphs when only a subset of fields is needed.
   - Avoid N+1 queries (use `.Include(...)` or projections; use `.AsSplitQuery()` if multiple collection `.Include()`s cause Cartesian explosion).

## Coding Standards

- Keep entity models in `Backend/Dotnet/Models/` focused on persistence; keep API contracts in `Backend/Dotnet/DTOs/`.
- Put complex table/index/relationship rules in `AppDbContext.OnModelCreating` (or `IEntityTypeConfiguration<T>` classes under `Data/Configurations/` as the schema grows).
- Store all timestamps in UTC (`DateTime.UtcNow`).
- Use `[JsonIgnore]` on back-navigation properties if entities are ever serialized, though returning DTOs is strongly preferred.

## Validation and Testing Steps

1. **Verify model & build:**
   ```powershell
   dotnet build Backend/Dotnet/Dysi.Api.csproj --configuration Release
   ```
2. **Inspect generated SQL before applying to any shared/Azure database:**
   ```powershell
   dotnet ef migrations script --idempotent --project Backend/Dotnet/Dysi.Api.csproj
   ```
3. **Apply locally against a dev database and verify:**
   ```powershell
   dotnet ef database update --project Backend/Dotnet/Dysi.Api.csproj
   ```
4. **Verify rollback (`Down()`):** Confirm the migration's `Down()` method cleanly reverses `Up()` without unintended data loss.

## Common Mistakes to Avoid

- Creating a unique index on an `nvarchar(max)` column (fails on SQL Server).
- Dropping or renaming columns in a single destructive migration without a backup/transition plan for existing production data.
- Editing old migrations that have already been applied to Azure SQL.
- Relying only on application-level uniqueness checks without a database unique index (race condition under concurrent requests).
- Running `Database.Migrate()` automatically on startup without understanding multi-instance deployment locks and rollback impact.

## Security Considerations

- Never put real SQL Server connection strings or credentials in `appsettings.json`, migrations, or scripts; use `dotnet user-secrets` locally and Azure App Service Configuration in production.
- Never interpolate user input into raw SQL (`FromSqlRaw`); always use parameterized EF Core LINQ queries or `FromSqlInterpolated`.
- Ensure tenant-scoped queries always include tenant/ownership predicates enforced from the authenticated backend context.
