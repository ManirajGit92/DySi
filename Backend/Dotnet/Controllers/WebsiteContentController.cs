using System.Text.Json;
using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/cms")]
public class WebsiteContentController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public WebsiteContentController(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // ── Menus ──

    [HttpGet("menus")]
    [AllowAnonymous]
    public async Task<IActionResult> GetMenus(
        [FromQuery] string? ownerUid,
        [FromQuery] int? websiteId,
        [FromQuery] bool includeHidden = false,
        CancellationToken ct = default)
    {
        var query = _db.WebsiteMenus.AsNoTracking().AsQueryable();
        if (websiteId.HasValue)
        {
            query = query.Where(m => m.WebsiteId == websiteId.Value);
        }
        else
        {
            query = string.IsNullOrWhiteSpace(ownerUid)
                ? query.Where(m => m.WebsiteId == null && (m.OwnerFirebaseUid == null || m.OwnerFirebaseUid == ""))
                : query.Where(m => m.WebsiteId == null && m.OwnerFirebaseUid == ownerUid);
        }

        if (!includeHidden)
            query = query.Where(m => m.IsVisible);

        var items = await query.OrderBy(m => m.SortOrder).ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("menus")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CreateMenu(
        [FromBody] UpsertWebsiteMenuDto dto,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        var effectiveWebsiteId = websiteId ?? dto.WebsiteId;
        if (!await CanAccessCmsScopeAsync(effectiveWebsiteId, ct))
            return Forbid();

        var isGlobal = !effectiveWebsiteId.HasValue && globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var ownerUserId = isGlobal ? null : _currentUser.UserId;
        var sectionKey = dto.SectionKey.Trim();

        var existing = await _db.WebsiteMenus.FirstOrDefaultAsync(m =>
            m.SectionKey == sectionKey &&
            (effectiveWebsiteId.HasValue
                ? m.WebsiteId == effectiveWebsiteId.Value
                : (m.WebsiteId == null && (isGlobal ? (m.OwnerFirebaseUid == null || m.OwnerFirebaseUid == "") : m.OwnerFirebaseUid == scopeUid))), ct);

        if (existing != null)
        {
            existing.Title = dto.Title.Trim();
            existing.RouteKey = dto.RouteKey.Trim();
            existing.SortOrder = dto.SortOrder;
            existing.IsVisible = dto.IsVisible;
            existing.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            return Ok(existing);
        }

        var menu = new WebsiteMenu
        {
            WebsiteId = effectiveWebsiteId,
            OwnerUserId = ownerUserId,
            OwnerFirebaseUid = scopeUid,
            Title = dto.Title.Trim(),
            RouteKey = dto.RouteKey.Trim(),
            SectionKey = sectionKey,
            SortOrder = dto.SortOrder,
            IsVisible = dto.IsVisible,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.WebsiteMenus.Add(menu);
        await _db.SaveChangesAsync(ct);
        return Ok(menu);
    }

    [HttpPut("menus/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpdateMenu(int id, [FromBody] UpsertWebsiteMenuDto dto, CancellationToken ct)
    {
        var menu = await _db.WebsiteMenus.FindAsync(new object[] { id }, ct);
        if (menu == null) return NotFound();
        if (!await CanModifyEntityAsync(menu.WebsiteId, menu.OwnerUserId, menu.OwnerFirebaseUid, ct)) return Forbid();

        menu.Title = dto.Title.Trim();
        menu.RouteKey = dto.RouteKey.Trim();
        menu.SectionKey = dto.SectionKey.Trim();
        menu.SortOrder = dto.SortOrder;
        menu.IsVisible = dto.IsVisible;
        menu.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(menu);
    }

    [HttpDelete("menus/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> DeleteMenu(int id, CancellationToken ct)
    {
        var menu = await _db.WebsiteMenus.FindAsync(new object[] { id }, ct);
        if (menu == null) return NotFound();
        if (!await CanModifyEntityAsync(menu.WebsiteId, menu.OwnerUserId, menu.OwnerFirebaseUid, ct)) return Forbid();

        _db.WebsiteMenus.Remove(menu);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ── Sections ──

    [HttpGet("sections")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSections(
        [FromQuery] string? ownerUid,
        [FromQuery] int? websiteId,
        [FromQuery] bool includeHidden = false,
        CancellationToken ct = default)
    {
        var query = _db.WebsiteSections.AsNoTracking().AsQueryable();
        if (websiteId.HasValue)
        {
            query = query.Where(s => s.WebsiteId == websiteId.Value);
        }
        else
        {
            query = string.IsNullOrWhiteSpace(ownerUid)
                ? query.Where(s => s.WebsiteId == null && (s.OwnerFirebaseUid == null || s.OwnerFirebaseUid == ""))
                : query.Where(s => s.WebsiteId == null && s.OwnerFirebaseUid == ownerUid);
        }

        if (!includeHidden)
            query = query.Where(s => s.IsVisible);

        var items = await query.OrderBy(s => s.SortOrder).ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("sections")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CreateSection(
        [FromBody] UpsertWebsiteSectionDto dto,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        var effectiveWebsiteId = websiteId ?? dto.WebsiteId;
        if (!await CanAccessCmsScopeAsync(effectiveWebsiteId, ct))
            return Forbid();

        var isGlobal = !effectiveWebsiteId.HasValue && globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var ownerUserId = isGlobal ? null : _currentUser.UserId;
        var sectionKey = dto.SectionKey.Trim();

        var existing = await _db.WebsiteSections.FirstOrDefaultAsync(s =>
            s.SectionKey == sectionKey &&
            (effectiveWebsiteId.HasValue
                ? s.WebsiteId == effectiveWebsiteId.Value
                : (s.WebsiteId == null && (isGlobal ? (s.OwnerFirebaseUid == null || s.OwnerFirebaseUid == "") : s.OwnerFirebaseUid == scopeUid))), ct);

        if (existing != null)
        {
            existing.Title = dto.Title.Trim();
            existing.Subtitle = dto.Subtitle.Trim();
            existing.Description = dto.Description;
            existing.ImageUrl = dto.ImageUrl.Trim();
            existing.ButtonText = dto.ButtonText.Trim();
            existing.ButtonLink = dto.ButtonLink.Trim();
            existing.BackgroundColor = dto.BackgroundColor.Trim();
            existing.TextColor = dto.TextColor.Trim();
            existing.FontFamily = dto.FontFamily.Trim();
            existing.FontSize = dto.FontSize.Trim();
            existing.LayoutType = dto.LayoutType.Trim();
            existing.IsDarkSection = dto.IsDarkSection;
            existing.IsVisible = dto.IsVisible;
            existing.SortOrder = dto.SortOrder;
            existing.BgTransparency = dto.BgTransparency;
            existing.CardsJson = dto.CardsJson;
            existing.FaqsJson = dto.FaqsJson;
            existing.GalleryJson = dto.GalleryJson;
            existing.SlidesJson = dto.SlidesJson;
            existing.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            return Ok(existing);
        }

        var section = new WebsiteSection
        {
            WebsiteId = effectiveWebsiteId,
            OwnerUserId = ownerUserId,
            OwnerFirebaseUid = scopeUid,
            SectionKey = sectionKey,
            Title = dto.Title.Trim(),
            Subtitle = dto.Subtitle.Trim(),
            Description = dto.Description,
            ImageUrl = dto.ImageUrl.Trim(),
            ButtonText = dto.ButtonText.Trim(),
            ButtonLink = dto.ButtonLink.Trim(),
            BackgroundColor = dto.BackgroundColor.Trim(),
            TextColor = dto.TextColor.Trim(),
            FontFamily = dto.FontFamily.Trim(),
            FontSize = dto.FontSize.Trim(),
            LayoutType = dto.LayoutType.Trim(),
            IsDarkSection = dto.IsDarkSection,
            IsVisible = dto.IsVisible,
            SortOrder = dto.SortOrder,
            BgTransparency = dto.BgTransparency,
            CardsJson = dto.CardsJson,
            FaqsJson = dto.FaqsJson,
            GalleryJson = dto.GalleryJson,
            SlidesJson = dto.SlidesJson,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.WebsiteSections.Add(section);
        await _db.SaveChangesAsync(ct);
        return Ok(section);
    }

    [HttpPut("sections/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpdateSection(int id, [FromBody] UpsertWebsiteSectionDto dto, CancellationToken ct)
    {
        var section = await _db.WebsiteSections.FindAsync(new object[] { id }, ct);
        if (section == null) return NotFound();
        if (!await CanModifyEntityAsync(section.WebsiteId, section.OwnerUserId, section.OwnerFirebaseUid, ct)) return Forbid();

        section.SectionKey = dto.SectionKey.Trim();
        section.Title = dto.Title.Trim();
        section.Subtitle = dto.Subtitle.Trim();
        section.Description = dto.Description;
        section.ImageUrl = dto.ImageUrl.Trim();
        section.ButtonText = dto.ButtonText.Trim();
        section.ButtonLink = dto.ButtonLink.Trim();
        section.BackgroundColor = dto.BackgroundColor.Trim();
        section.TextColor = dto.TextColor.Trim();
        section.FontFamily = dto.FontFamily.Trim();
        section.FontSize = dto.FontSize.Trim();
        section.LayoutType = dto.LayoutType.Trim();
        section.IsDarkSection = dto.IsDarkSection;
        section.IsVisible = dto.IsVisible;
        section.SortOrder = dto.SortOrder;
        section.BgTransparency = dto.BgTransparency;
        section.CardsJson = dto.CardsJson;
        section.FaqsJson = dto.FaqsJson;
        section.GalleryJson = dto.GalleryJson;
        section.SlidesJson = dto.SlidesJson;
        section.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(section);
    }

    [HttpDelete("sections/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> DeleteSection(int id, CancellationToken ct)
    {
        var section = await _db.WebsiteSections.FindAsync(new object[] { id }, ct);
        if (section == null) return NotFound();
        if (!await CanModifyEntityAsync(section.WebsiteId, section.OwnerUserId, section.OwnerFirebaseUid, ct)) return Forbid();

        _db.WebsiteSections.Remove(section);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ── Settings (Theme / Header / Footer) ──

    [HttpGet("settings")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSettings(
        [FromQuery] string? ownerUid,
        [FromQuery] int? websiteId,
        CancellationToken ct = default)
    {
        var scopeKey = websiteId.HasValue
            ? $"website:{websiteId.Value}"
            : (string.IsNullOrWhiteSpace(ownerUid) ? "global" : ownerUid.Trim());
        var setting = await _db.WebsiteSettings.AsNoTracking()
            .FirstOrDefaultAsync(s =>
                websiteId.HasValue
                    ? (s.WebsiteId == websiteId.Value || s.ScopeKey == scopeKey)
                    : s.ScopeKey == scopeKey, ct);
        return Ok(setting ?? new WebsiteSetting { ScopeKey = scopeKey, WebsiteId = websiteId });
    }

    [HttpPut("settings")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpsertSettings(
        [FromBody] UpsertWebsiteSettingsDto dto,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        var effectiveWebsiteId = websiteId ?? dto.WebsiteId;
        if (!await CanAccessCmsScopeAsync(effectiveWebsiteId, ct))
            return Forbid();

        var isGlobal = !effectiveWebsiteId.HasValue && globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var scopeKey = effectiveWebsiteId.HasValue ? $"website:{effectiveWebsiteId.Value}" : (scopeUid ?? "global");

        var setting = await _db.WebsiteSettings.FirstOrDefaultAsync(s =>
            effectiveWebsiteId.HasValue
                ? (s.WebsiteId == effectiveWebsiteId.Value || s.ScopeKey == scopeKey)
                : s.ScopeKey == scopeKey, ct);
        if (setting == null)
        {
            setting = new WebsiteSetting
            {
                ScopeKey = scopeKey,
                OwnerUserId = isGlobal ? null : _currentUser.UserId,
                OwnerFirebaseUid = scopeUid,
                WebsiteId = effectiveWebsiteId
            };
            _db.WebsiteSettings.Add(setting);
        }

        if (dto.ThemeSettingsJson != null) setting.ThemeSettingsJson = dto.ThemeSettingsJson;
        if (dto.HeaderSettingsJson != null) setting.HeaderSettingsJson = dto.HeaderSettingsJson;
        if (dto.FooterSettingsJson != null) setting.FooterSettingsJson = dto.FooterSettingsJson;
        setting.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(setting);
    }

    // ── Custom HTML / CSS / JS Pages (scoped to creator UserId & WebsiteId/Domain) ──

    [HttpGet("pages")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCustomPages(
        [FromQuery] int? websiteId,
        [FromQuery] string? ownerUid,
        [FromQuery] bool includeHidden = false,
        CancellationToken ct = default)
    {
        var query = _db.WebsiteCustomPages.AsNoTracking().AsQueryable();
        if (websiteId.HasValue)
        {
            var site = await _db.Websites.AsNoTracking().FirstOrDefaultAsync(w => w.Id == websiteId.Value, ct);
            if (site == null)
                return Ok(Array.Empty<WebsiteCustomPage>());

            query = query.Where(p =>
                p.WebsiteId == websiteId.Value &&
                (!site.OwnerUserId.HasValue || p.OwnerUserId == site.OwnerUserId.Value));
        }
        else if (!string.IsNullOrWhiteSpace(ownerUid))
        {
            query = query.Where(p => p.WebsiteId == null && p.OwnerFirebaseUid == ownerUid.Trim());
        }
        else
        {
            query = query.Where(p => p.WebsiteId == null && p.ScopeKey == "global");
        }

        if (!includeHidden)
            query = query.Where(p => p.IsPublished);

        var pages = await query.OrderBy(p => p.Name).ToListAsync(ct);
        return Ok(pages);
    }

    [HttpPost("pages")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CreateCustomPage(
        [FromBody] UpsertWebsiteCustomPageDto dto,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        var effectiveWebsiteId = websiteId ?? dto.WebsiteId;
        if (!await CanAccessCmsScopeAsync(effectiveWebsiteId, ct))
            return Forbid();

        if (!_currentUser.UserId.HasValue)
            return Unauthorized(new { message = "Authenticated user ID is required." });

        var normalizedSlug = NormalizeCustomPageSlug(dto.RouteSlug);
        if (string.IsNullOrWhiteSpace(normalizedSlug))
            return BadRequest(new { message = "A valid routing name is required." });

        var isGlobal = !effectiveWebsiteId.HasValue && globalScope && _currentUser.IsSuperAdmin;
        var scopeKey = effectiveWebsiteId.HasValue
            ? $"website:{effectiveWebsiteId.Value}"
            : (isGlobal ? "global" : $"user:{_currentUser.UserId.Value}");

        var duplicate = await _db.WebsiteCustomPages.AsNoTracking()
            .AnyAsync(p => p.ScopeKey == scopeKey && p.RouteSlug == normalizedSlug, ct);
        if (duplicate)
            return Conflict(new { message = $"Routing name '{normalizedSlug}' already exists for this domain." });

        var page = new WebsiteCustomPage
        {
            WebsiteId = effectiveWebsiteId,
            OwnerUserId = _currentUser.UserId.Value,
            OwnerFirebaseUid = _currentUser.FirebaseUid ?? _currentUser.UserId.Value.ToString(),
            ScopeKey = scopeKey,
            Name = dto.Name.Trim(),
            RouteSlug = normalizedSlug,
            HtmlContent = dto.HtmlContent ?? string.Empty,
            CssContent = dto.CssContent ?? string.Empty,
            JsContent = dto.JsContent ?? string.Empty,
            IsPublished = dto.IsPublished,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.WebsiteCustomPages.Add(page);
        await _db.SaveChangesAsync(ct);
        return Ok(page);
    }

    [HttpPut("pages/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpdateCustomPage(int id, [FromBody] UpsertWebsiteCustomPageDto dto, CancellationToken ct)
    {
        var page = await _db.WebsiteCustomPages.FindAsync(new object[] { id }, ct);
        if (page == null) return NotFound();
        if (!await CanModifyEntityAsync(page.WebsiteId, page.OwnerUserId, page.OwnerFirebaseUid, ct))
            return Forbid();

        var normalizedSlug = NormalizeCustomPageSlug(dto.RouteSlug);
        if (string.IsNullOrWhiteSpace(normalizedSlug))
            return BadRequest(new { message = "A valid routing name is required." });

        var duplicate = await _db.WebsiteCustomPages.AsNoTracking()
            .AnyAsync(p => p.Id != id && p.ScopeKey == page.ScopeKey && p.RouteSlug == normalizedSlug, ct);
        if (duplicate)
            return Conflict(new { message = $"Routing name '{normalizedSlug}' already exists for this domain." });

        page.Name = dto.Name.Trim();
        page.RouteSlug = normalizedSlug;
        page.HtmlContent = dto.HtmlContent ?? string.Empty;
        page.CssContent = dto.CssContent ?? string.Empty;
        page.JsContent = dto.JsContent ?? string.Empty;
        page.IsPublished = dto.IsPublished;
        page.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(page);
    }

    [HttpDelete("pages/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> DeleteCustomPage(int id, CancellationToken ct)
    {
        var page = await _db.WebsiteCustomPages.FindAsync(new object[] { id }, ct);
        if (page == null) return NotFound();
        if (!await CanModifyEntityAsync(page.WebsiteId, page.OwnerUserId, page.OwnerFirebaseUid, ct))
            return Forbid();

        _db.WebsiteCustomPages.Remove(page);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static string NormalizeCustomPageSlug(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var trimmed = raw.Trim().Trim('/').ToLowerInvariant();
        var sb = new System.Text.StringBuilder(trimmed.Length);
        var prevHyphen = false;
        foreach (var ch in trimmed)
        {
            if (char.IsLetterOrDigit(ch))
            {
                sb.Append(ch);
                prevHyphen = false;
            }
            else if (!prevHyphen && sb.Length > 0)
            {
                sb.Append('-');
                prevHyphen = true;
            }
        }
        return sb.ToString().Trim('-');
    }

    // ── Content History & Template Snapshot Application ──

    [HttpGet("history")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetHistory(
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        if (!await CanAccessCmsScopeAsync(websiteId, ct))
            return Forbid();

        var scopeUid = ResolveWriteScopeUid(globalScope);
        var scopeKey = websiteId.HasValue ? $"website:{websiteId.Value}" : (scopeUid ?? "global");

        var items = await _db.ContentHistorySnapshots
            .AsNoTracking()
            .Where(h => h.ScopeKey == scopeKey)
            .OrderByDescending(h => h.CreatedAt)
            .Select(h => new
            {
                h.Id,
                h.Label,
                h.SourceType,
                h.TemplateName,
                h.CreatedAt,
                hasAgentConfig = !string.IsNullOrWhiteSpace(h.AgentConfigJson)
            })
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost("apply-snapshot")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> ApplySnapshot(
        [FromBody] ApplyContentSnapshotDto dto,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        if (!await CanAccessCmsScopeAsync(websiteId, ct))
            return Forbid();

        var isGlobal = !websiteId.HasValue && globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var scopeKey = websiteId.HasValue ? $"website:{websiteId.Value}" : (scopeUid ?? "global");
        var ownerUserId = isGlobal ? null : _currentUser.UserId;

        var strategy = _db.Database.CreateExecutionStrategy();
        ContentHistorySnapshot? backup = null;

        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            if (dto.BackupCurrent)
            {
                backup = await CreateBackupSnapshotAsync(
                    isGlobal,
                    websiteId,
                    scopeUid,
                    scopeKey,
                    ownerUserId,
                    dto.BackupLabel ?? $"Backup before applying {dto.TemplateName ?? "template"}",
                    dto.TemplateName,
                    ct);
            }

            await ReplaceScopeContentAsync(
                isGlobal,
                websiteId,
                scopeUid,
                scopeKey,
                ownerUserId,
                dto.Menus,
                dto.Sections,
                dto.ThemeSettingsJson,
                dto.HeaderSettingsJson,
                dto.FooterSettingsJson,
                dto.AgentConfigJson,
                ct);

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

        return Ok(new
        {
            success = true,
            backupId = backup?.Id,
            templateName = dto.TemplateName
        });
    }

    [HttpPost("history/{id:int}/restore")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> RestoreHistory(
        int id,
        [FromBody] RestoreHistorySnapshotDto dto,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        if (!await CanAccessCmsScopeAsync(websiteId, ct))
            return Forbid();

        var isGlobal = !websiteId.HasValue && globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var scopeKey = websiteId.HasValue ? $"website:{websiteId.Value}" : (scopeUid ?? "global");
        var ownerUserId = isGlobal ? null : _currentUser.UserId;

        var snapshot = await _db.ContentHistorySnapshots.FirstOrDefaultAsync(h => h.Id == id && h.ScopeKey == scopeKey, ct);
        if (snapshot == null)
            return NotFound(new { message = "Content history snapshot not found." });

        var jsonOpts = new JsonSerializerOptions { PropertyNameCaseInsensitive = true };
        var menus = JsonSerializer.Deserialize<List<UpsertWebsiteMenuDto>>(snapshot.MenusJson, jsonOpts) ?? new();
        var sections = JsonSerializer.Deserialize<List<UpsertWebsiteSectionDto>>(snapshot.SectionsJson, jsonOpts) ?? new();

        var strategy = _db.Database.CreateExecutionStrategy();
        ContentHistorySnapshot? backup = null;

        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            if (dto.BackupCurrent)
            {
                backup = await CreateBackupSnapshotAsync(
                    isGlobal,
                    websiteId,
                    scopeUid,
                    scopeKey,
                    ownerUserId,
                    dto.BackupLabel ?? $"Backup before restoring '{snapshot.Label}'",
                    snapshot.TemplateName,
                    ct);
            }

            await ReplaceScopeContentAsync(
                isGlobal,
                websiteId,
                scopeUid,
                scopeKey,
                ownerUserId,
                menus,
                sections,
                snapshot.ThemeSettingsJson,
                snapshot.HeaderSettingsJson,
                snapshot.FooterSettingsJson,
                snapshot.AgentConfigJson,
                ct);

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

        return Ok(new
        {
            success = true,
            restoredId = snapshot.Id,
            backupId = backup?.Id
        });
    }

    [HttpDelete("history/{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> DeleteHistory(
        int id,
        [FromQuery] bool globalScope = false,
        [FromQuery] int? websiteId = null,
        CancellationToken ct = default)
    {
        if (!await CanAccessCmsScopeAsync(websiteId, ct))
            return Forbid();

        var scopeUid = ResolveWriteScopeUid(globalScope);
        var scopeKey = websiteId.HasValue ? $"website:{websiteId.Value}" : (scopeUid ?? "global");

        var snapshot = await _db.ContentHistorySnapshots.FirstOrDefaultAsync(h => h.Id == id && h.ScopeKey == scopeKey, ct);
        if (snapshot == null)
            return NotFound();

        _db.ContentHistorySnapshots.Remove(snapshot);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private async Task<ContentHistorySnapshot> CreateBackupSnapshotAsync(
        bool isGlobal,
        int? websiteId,
        string? scopeUid,
        string scopeKey,
        int? ownerUserId,
        string label,
        string? templateName,
        CancellationToken ct)
    {
        var currentMenus = await _db.WebsiteMenus.AsNoTracking()
            .Where(m => websiteId.HasValue
                ? m.WebsiteId == websiteId.Value
                : (m.WebsiteId == null && (isGlobal ? (m.OwnerFirebaseUid == null || m.OwnerFirebaseUid == "") : m.OwnerFirebaseUid == scopeUid)))
            .OrderBy(m => m.SortOrder)
            .Select(m => new UpsertWebsiteMenuDto
            {
                WebsiteId = m.WebsiteId,
                Title = m.Title,
                RouteKey = m.RouteKey,
                SectionKey = m.SectionKey,
                SortOrder = m.SortOrder,
                IsVisible = m.IsVisible
            })
            .ToListAsync(ct);

        var currentSections = await _db.WebsiteSections.AsNoTracking()
            .Where(s => websiteId.HasValue
                ? s.WebsiteId == websiteId.Value
                : (s.WebsiteId == null && (isGlobal ? (s.OwnerFirebaseUid == null || s.OwnerFirebaseUid == "") : s.OwnerFirebaseUid == scopeUid)))
            .OrderBy(s => s.SortOrder)
            .Select(s => new UpsertWebsiteSectionDto
            {
                WebsiteId = s.WebsiteId,
                SectionKey = s.SectionKey,
                Title = s.Title,
                Subtitle = s.Subtitle,
                Description = s.Description,
                ImageUrl = s.ImageUrl,
                ButtonText = s.ButtonText,
                ButtonLink = s.ButtonLink,
                BackgroundColor = s.BackgroundColor,
                TextColor = s.TextColor,
                FontFamily = s.FontFamily,
                FontSize = s.FontSize,
                LayoutType = s.LayoutType,
                IsDarkSection = s.IsDarkSection,
                IsVisible = s.IsVisible,
                SortOrder = s.SortOrder,
                BgTransparency = s.BgTransparency,
                CardsJson = s.CardsJson,
                FaqsJson = s.FaqsJson,
                GalleryJson = s.GalleryJson,
                SlidesJson = s.SlidesJson
            })
            .ToListAsync(ct);

        var currentSettings = await _db.WebsiteSettings.AsNoTracking()
            .FirstOrDefaultAsync(s => websiteId.HasValue ? (s.WebsiteId == websiteId.Value || s.ScopeKey == scopeKey) : s.ScopeKey == scopeKey, ct);
        var currentAgent = await _db.AgentConfigs.AsNoTracking()
            .FirstOrDefaultAsync(a => a.ConfigKey == "global", ct);

        var snapshot = new ContentHistorySnapshot
        {
            OwnerUserId = ownerUserId,
            OwnerFirebaseUid = scopeUid,
            ScopeKey = scopeKey,
            Label = label.Length > 250 ? label[..250] : label,
            SourceType = "backup",
            TemplateName = templateName,
            MenusJson = JsonSerializer.Serialize(currentMenus),
            SectionsJson = JsonSerializer.Serialize(currentSections),
            ThemeSettingsJson = currentSettings?.ThemeSettingsJson,
            HeaderSettingsJson = currentSettings?.HeaderSettingsJson,
            FooterSettingsJson = currentSettings?.FooterSettingsJson,
            AgentConfigJson = currentAgent?.ConfigJson,
            CreatedAt = DateTime.UtcNow
        };

        _db.ContentHistorySnapshots.Add(snapshot);
        return snapshot;
    }

    private async Task ReplaceScopeContentAsync(
        bool isGlobal,
        int? websiteId,
        string? scopeUid,
        string scopeKey,
        int? ownerUserId,
        List<UpsertWebsiteMenuDto> menus,
        List<UpsertWebsiteSectionDto> sections,
        string? themeSettingsJson,
        string? headerSettingsJson,
        string? footerSettingsJson,
        string? agentConfigJson,
        CancellationToken ct)
    {
        var oldMenus = await _db.WebsiteMenus
            .Where(m => websiteId.HasValue
                ? m.WebsiteId == websiteId.Value
                : (m.WebsiteId == null && (isGlobal ? (m.OwnerFirebaseUid == null || m.OwnerFirebaseUid == "") : m.OwnerFirebaseUid == scopeUid)))
            .ToListAsync(ct);
        _db.WebsiteMenus.RemoveRange(oldMenus);

        var oldSections = await _db.WebsiteSections
            .Where(s => websiteId.HasValue
                ? s.WebsiteId == websiteId.Value
                : (s.WebsiteId == null && (isGlobal ? (s.OwnerFirebaseUid == null || s.OwnerFirebaseUid == "") : s.OwnerFirebaseUid == scopeUid)))
            .ToListAsync(ct);
        _db.WebsiteSections.RemoveRange(oldSections);

        foreach (var dto in menus)
        {
            _db.WebsiteMenus.Add(new WebsiteMenu
            {
                WebsiteId = websiteId ?? dto.WebsiteId,
                OwnerUserId = ownerUserId,
                OwnerFirebaseUid = scopeUid,
                Title = dto.Title.Trim(),
                RouteKey = dto.RouteKey.Trim(),
                SectionKey = dto.SectionKey.Trim(),
                SortOrder = dto.SortOrder,
                IsVisible = dto.IsVisible,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }

        foreach (var dto in sections)
        {
            _db.WebsiteSections.Add(new WebsiteSection
            {
                WebsiteId = websiteId ?? dto.WebsiteId,
                OwnerUserId = ownerUserId,
                OwnerFirebaseUid = scopeUid,
                SectionKey = dto.SectionKey.Trim(),
                Title = dto.Title.Trim(),
                Subtitle = dto.Subtitle.Trim(),
                Description = dto.Description,
                ImageUrl = dto.ImageUrl.Trim(),
                ButtonText = dto.ButtonText.Trim(),
                ButtonLink = dto.ButtonLink.Trim(),
                BackgroundColor = dto.BackgroundColor.Trim(),
                TextColor = dto.TextColor.Trim(),
                FontFamily = dto.FontFamily.Trim(),
                FontSize = dto.FontSize.Trim(),
                LayoutType = dto.LayoutType.Trim(),
                IsDarkSection = dto.IsDarkSection,
                IsVisible = dto.IsVisible,
                SortOrder = dto.SortOrder,
                BgTransparency = dto.BgTransparency,
                CardsJson = dto.CardsJson,
                FaqsJson = dto.FaqsJson,
                GalleryJson = dto.GalleryJson,
                SlidesJson = dto.SlidesJson,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            });
        }

        var setting = await _db.WebsiteSettings.FirstOrDefaultAsync(s =>
            websiteId.HasValue ? (s.WebsiteId == websiteId.Value || s.ScopeKey == scopeKey) : s.ScopeKey == scopeKey, ct);
        if (setting == null)
        {
            setting = new WebsiteSetting
            {
                WebsiteId = websiteId,
                ScopeKey = scopeKey,
                OwnerUserId = ownerUserId,
                OwnerFirebaseUid = scopeUid
            };
            _db.WebsiteSettings.Add(setting);
        }
        if (themeSettingsJson != null) setting.ThemeSettingsJson = themeSettingsJson;
        if (headerSettingsJson != null) setting.HeaderSettingsJson = headerSettingsJson;
        if (footerSettingsJson != null) setting.FooterSettingsJson = footerSettingsJson;
        setting.UpdatedAt = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(agentConfigJson) && !websiteId.HasValue)
        {
            var agent = await _db.AgentConfigs.FirstOrDefaultAsync(a => a.ConfigKey == "global", ct);
            if (agent == null)
            {
                agent = new AgentConfig { ConfigKey = "global" };
                _db.AgentConfigs.Add(agent);
            }
            agent.ConfigJson = agentConfigJson;
            agent.UpdatedAt = DateTime.UtcNow;
        }
    }

    private async Task<bool> CanAccessCmsScopeAsync(int? websiteId, CancellationToken ct)
    {
        if (websiteId.HasValue)
        {
            var site = await _db.Websites.AsNoTracking().FirstOrDefaultAsync(w => w.Id == websiteId.Value, ct);
            return site != null && _currentUser.OwnsRecord(site.OwnerUserId, site.OwnerFirebaseUid);
        }
        return _currentUser.IsAdmin;
    }

    private async Task<bool> CanModifyEntityAsync(int? websiteId, int? targetOwnerUserId, string? targetOwnerUid, CancellationToken ct)
    {
        if (websiteId.HasValue)
        {
            return await CanAccessCmsScopeAsync(websiteId, ct);
        }
        return _currentUser.IsAdmin && _currentUser.OwnsRecord(targetOwnerUserId, targetOwnerUid);
    }

    private string? ResolveWriteScopeUid(bool globalScope)
    {
        if (globalScope && _currentUser.IsSuperAdmin)
            return null;
        return _currentUser.FirebaseUid ?? _currentUser.UserId?.ToString();
    }
}
