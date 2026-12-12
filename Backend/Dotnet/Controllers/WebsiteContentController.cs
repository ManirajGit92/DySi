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
    public async Task<IActionResult> GetMenus([FromQuery] string? ownerUid, [FromQuery] bool includeHidden = false, CancellationToken ct = default)
    {
        var query = _db.WebsiteMenus.AsNoTracking().AsQueryable();
        query = string.IsNullOrWhiteSpace(ownerUid)
            ? query.Where(m => m.OwnerFirebaseUid == null || m.OwnerFirebaseUid == "")
            : query.Where(m => m.OwnerFirebaseUid == ownerUid);

        if (!includeHidden)
            query = query.Where(m => m.IsVisible);

        var items = await query.OrderBy(m => m.SortOrder).ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("menus")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> CreateMenu([FromBody] UpsertWebsiteMenuDto dto, [FromQuery] bool globalScope = false, CancellationToken ct = default)
    {
        var isGlobal = globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var ownerUserId = isGlobal ? null : _currentUser.UserId;
        var sectionKey = dto.SectionKey.Trim();

        var existing = await _db.WebsiteMenus.FirstOrDefaultAsync(m =>
            m.SectionKey == sectionKey &&
            (isGlobal ? (m.OwnerFirebaseUid == null || m.OwnerFirebaseUid == "") : m.OwnerFirebaseUid == scopeUid), ct);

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
            WebsiteId = dto.WebsiteId,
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
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> UpdateMenu(int id, [FromBody] UpsertWebsiteMenuDto dto, CancellationToken ct)
    {
        var menu = await _db.WebsiteMenus.FindAsync(new object[] { id }, ct);
        if (menu == null) return NotFound();
        if (!CanModifyScope(menu.OwnerUserId, menu.OwnerFirebaseUid)) return Forbid();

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
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> DeleteMenu(int id, CancellationToken ct)
    {
        var menu = await _db.WebsiteMenus.FindAsync(new object[] { id }, ct);
        if (menu == null) return NotFound();
        if (!CanModifyScope(menu.OwnerUserId, menu.OwnerFirebaseUid)) return Forbid();

        _db.WebsiteMenus.Remove(menu);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ── Sections ──

    [HttpGet("sections")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSections([FromQuery] string? ownerUid, [FromQuery] bool includeHidden = false, CancellationToken ct = default)
    {
        var query = _db.WebsiteSections.AsNoTracking().AsQueryable();
        query = string.IsNullOrWhiteSpace(ownerUid)
            ? query.Where(s => s.OwnerFirebaseUid == null || s.OwnerFirebaseUid == "")
            : query.Where(s => s.OwnerFirebaseUid == ownerUid);

        if (!includeHidden)
            query = query.Where(s => s.IsVisible);

        var items = await query.OrderBy(s => s.SortOrder).ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("sections")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> CreateSection([FromBody] UpsertWebsiteSectionDto dto, [FromQuery] bool globalScope = false, CancellationToken ct = default)
    {
        var isGlobal = globalScope && _currentUser.IsSuperAdmin;
        var scopeUid = isGlobal ? null : (_currentUser.FirebaseUid ?? _currentUser.UserId?.ToString());
        var ownerUserId = isGlobal ? null : _currentUser.UserId;
        var sectionKey = dto.SectionKey.Trim();

        var existing = await _db.WebsiteSections.FirstOrDefaultAsync(s =>
            s.SectionKey == sectionKey &&
            (isGlobal ? (s.OwnerFirebaseUid == null || s.OwnerFirebaseUid == "") : s.OwnerFirebaseUid == scopeUid), ct);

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
            WebsiteId = dto.WebsiteId,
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
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> UpdateSection(int id, [FromBody] UpsertWebsiteSectionDto dto, CancellationToken ct)
    {
        var section = await _db.WebsiteSections.FindAsync(new object[] { id }, ct);
        if (section == null) return NotFound();
        if (!CanModifyScope(section.OwnerUserId, section.OwnerFirebaseUid)) return Forbid();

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
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> DeleteSection(int id, CancellationToken ct)
    {
        var section = await _db.WebsiteSections.FindAsync(new object[] { id }, ct);
        if (section == null) return NotFound();
        if (!CanModifyScope(section.OwnerUserId, section.OwnerFirebaseUid)) return Forbid();

        _db.WebsiteSections.Remove(section);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ── Settings (Theme / Header / Footer) ──

    [HttpGet("settings")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSettings([FromQuery] string? ownerUid, CancellationToken ct = default)
    {
        var scopeKey = string.IsNullOrWhiteSpace(ownerUid) ? "global" : ownerUid.Trim();
        var setting = await _db.WebsiteSettings.AsNoTracking().FirstOrDefaultAsync(s => s.ScopeKey == scopeKey, ct);
        return Ok(setting ?? new WebsiteSetting { ScopeKey = scopeKey });
    }

    [HttpPut("settings")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> UpsertSettings([FromBody] UpsertWebsiteSettingsDto dto, [FromQuery] bool globalScope = false, CancellationToken ct = default)
    {
        var scopeUid = ResolveWriteScopeUid(globalScope);
        var scopeKey = scopeUid ?? "global";

        var setting = await _db.WebsiteSettings.FirstOrDefaultAsync(s => s.ScopeKey == scopeKey, ct);
        if (setting == null)
        {
            setting = new WebsiteSetting
            {
                ScopeKey = scopeKey,
                OwnerUserId = globalScope && _currentUser.IsSuperAdmin ? null : _currentUser.UserId,
                OwnerFirebaseUid = scopeUid,
                WebsiteId = dto.WebsiteId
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

    private string? ResolveWriteScopeUid(bool globalScope)
    {
        if (globalScope && _currentUser.IsSuperAdmin)
            return null;
        return _currentUser.FirebaseUid ?? _currentUser.UserId?.ToString();
    }

    private bool CanModifyScope(int? targetOwnerUserId, string? targetOwnerUid)
    {
        return _currentUser.OwnsRecord(targetOwnerUserId, targetOwnerUid);
    }
}
