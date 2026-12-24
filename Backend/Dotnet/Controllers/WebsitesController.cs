using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebsitesController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ICurrentUserService _currentUser;
    private readonly IWebsiteSlugService _slugService;

    public WebsitesController(
        AppDbContext context,
        ICurrentUserService currentUser,
        IWebsiteSlugService slugService)
    {
        _context = context;
        _currentUser = currentUser;
        _slugService = slugService;
    }

    // ── API 1: Get public website by slug ──
    // GET: api/websites/slug/{slug}
    [HttpGet("slug/{slug}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetBySlug(string slug, CancellationToken ct)
    {
        var normalized = _slugService.NormalizeSlug(slug);
        if (string.IsNullOrWhiteSpace(normalized) || _slugService.IsReserved(normalized))
        {
            return NotFound(new { success = false, code = "NOT_FOUND", message = "Website not found." });
        }

        var website = await FindWebsiteBySlugAsync(normalized, ct);
        if (website == null)
        {
            return NotFound(new { success = false, code = "NOT_FOUND", message = "Website not found." });
        }

        var effectiveStatus = ResolveEffectiveStatus(website);
        if (!IsPubliclyAccessible(website, effectiveStatus))
        {
            return NotFound(new
            {
                success = false,
                code = "UNAVAILABLE",
                message = "This website is not currently available."
            });
        }

        return Ok(new
        {
            success = true,
            data = MapPublicSummary(website, effectiveStatus)
        });
    }

    // ── API 2: Get public website pages & theme configuration by slug ──
    // GET: api/websites/slug/{slug}/pages
    [HttpGet("slug/{slug}/pages")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPagesBySlug(string slug, CancellationToken ct)
    {
        var normalized = _slugService.NormalizeSlug(slug);
        if (string.IsNullOrWhiteSpace(normalized) || _slugService.IsReserved(normalized))
        {
            return NotFound(new { success = false, code = "NOT_FOUND", message = "Website not found." });
        }

        var website = await FindWebsiteBySlugAsync(normalized, ct);
        if (website == null)
        {
            return NotFound(new { success = false, code = "NOT_FOUND", message = "Website not found." });
        }

        var effectiveStatus = ResolveEffectiveStatus(website);
        if (!IsPubliclyAccessible(website, effectiveStatus))
        {
            return NotFound(new
            {
                success = false,
                code = "UNAVAILABLE",
                message = "This website is not currently available."
            });
        }

        // Strict tenant-scoped queries (zero fallback to global/other-tenant records)
        var menus = await _context.WebsiteMenus
            .AsNoTracking()
            .Where(m => m.IsVisible && (
                m.WebsiteId == website.Id ||
                (m.WebsiteId == null && website.OwnerUserId.HasValue && m.OwnerUserId == website.OwnerUserId.Value) ||
                (m.WebsiteId == null && !string.IsNullOrWhiteSpace(website.OwnerFirebaseUid) && m.OwnerFirebaseUid == website.OwnerFirebaseUid)))
            .OrderBy(m => m.SortOrder)
            .ToListAsync(ct);

        var sections = await _context.WebsiteSections
            .AsNoTracking()
            .Where(s => s.IsVisible && (
                s.WebsiteId == website.Id ||
                (s.WebsiteId == null && website.OwnerUserId.HasValue && s.OwnerUserId == website.OwnerUserId.Value) ||
                (s.WebsiteId == null && !string.IsNullOrWhiteSpace(website.OwnerFirebaseUid) && s.OwnerFirebaseUid == website.OwnerFirebaseUid)))
            .OrderBy(s => s.SortOrder)
            .ToListAsync(ct);

        var settings = await _context.WebsiteSettings
            .AsNoTracking()
            .FirstOrDefaultAsync(s =>
                s.WebsiteId == website.Id ||
                (s.WebsiteId == null && website.OwnerUserId.HasValue && s.OwnerUserId == website.OwnerUserId.Value) ||
                (s.WebsiteId == null && !string.IsNullOrWhiteSpace(website.OwnerFirebaseUid) && s.OwnerFirebaseUid == website.OwnerFirebaseUid), ct);

        var customPages = await _context.WebsiteCustomPages
            .AsNoTracking()
            .Where(p => p.IsPublished &&
                        p.WebsiteId == website.Id &&
                        (!website.OwnerUserId.HasValue || p.OwnerUserId == website.OwnerUserId.Value))
            .OrderBy(p => p.Name)
            .Select(p => new
            {
                id = p.Id,
                name = p.Name,
                routeSlug = p.RouteSlug,
                html = p.HtmlContent,
                css = p.CssContent,
                js = p.JsContent,
                isPublished = p.IsPublished,
                ownerUserId = p.OwnerUserId,
                websiteId = p.WebsiteId,
                updatedAt = p.UpdatedAt
            })
            .ToListAsync(ct);

        return Ok(new
        {
            success = true,
            data = new
            {
                website = MapPublicSummary(website, effectiveStatus),
                menus,
                sections,
                customPages,
                settings = settings == null
                    ? null
                    : new
                    {
                        settings.ThemeSettingsJson,
                        settings.HeaderSettingsJson,
                        settings.FooterSettingsJson
                    }
            }
        });
    }

    // ── API 3: Get authenticated website administration details by slug ──
    // GET: api/websites/slug/{slug}/admin
    [HttpGet("slug/{slug}/admin")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetAdminBySlug(string slug, CancellationToken ct)
    {
        var normalized = _slugService.NormalizeSlug(slug);
        if (string.IsNullOrWhiteSpace(normalized) || _slugService.IsReserved(normalized))
        {
            return NotFound(new { success = false, code = "NOT_FOUND", message = "Website not found." });
        }

        var website = await FindWebsiteBySlugAsync(normalized, ct);
        if (website == null)
        {
            return NotFound(new { success = false, code = "NOT_FOUND", message = "Website not found." });
        }

        // Strict backend authorization: owner or SuperAdmin only
        if (!_currentUser.OwnsRecord(website.OwnerUserId, website.OwnerFirebaseUid))
        {
            return StatusCode(403, new
            {
                success = false,
                code = "FORBIDDEN",
                message = "You are not authorized to access this website's administration area."
            });
        }

        var effectiveStatus = ResolveEffectiveStatus(website);
        var menuCount = await _context.WebsiteMenus.AsNoTracking()
            .CountAsync(m => m.WebsiteId == website.Id || (m.WebsiteId == null && website.OwnerUserId.HasValue && m.OwnerUserId == website.OwnerUserId.Value), ct);
        var sectionCount = await _context.WebsiteSections.AsNoTracking()
            .CountAsync(s => s.WebsiteId == website.Id || (s.WebsiteId == null && website.OwnerUserId.HasValue && s.OwnerUserId == website.OwnerUserId.Value), ct);

        return Ok(new
        {
            success = true,
            data = new
            {
                websiteId = website.Id,
                projectRequestId = website.ProjectRequestId,
                businessName = website.BusinessName,
                businessType = website.BusinessType,
                websiteSlug = website.WebsiteSlug ?? website.NormalizedSubdomain ?? string.Empty,
                primaryDomain = website.ProjectRequest?.PrimaryDomain ?? website.DomainName,
                templateName = website.TemplateName,
                primaryColor = website.PrimaryColor,
                status = effectiveStatus,
                isPublished = website.IsPublished,
                isPubliclyAccessible = IsPubliclyAccessible(website, effectiveStatus),
                domainStatus = website.DomainStatus,
                menuCount,
                sectionCount,
                createdAt = website.CreatedAt,
                updatedAt = website.UpdatedAt
            }
        });
    }

    // ── Publish / Unpublish toggle ──
    // PATCH: api/websites/{id}/publish
    [HttpPatch("{id:int}/publish")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpdatePublishState(int id, [FromBody] UpdateWebsitePublishDto dto, CancellationToken ct)
    {
        var website = await _context.Websites.Include(w => w.ProjectRequest).FirstOrDefaultAsync(w => w.Id == id, ct);
        if (website == null)
            return NotFound(new { message = "Website not found." });

        if (!_currentUser.OwnsRecord(website.OwnerUserId, website.OwnerFirebaseUid))
            return Forbid();

        website.IsPublished = dto.IsPublished;
        website.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(ct);

        var effectiveStatus = ResolveEffectiveStatus(website);
        return Ok(new
        {
            success = true,
            websiteId = website.Id,
            websiteSlug = website.WebsiteSlug,
            isPublished = website.IsPublished,
            status = effectiveStatus,
            isPubliclyAccessible = IsPubliclyAccessible(website, effectiveStatus)
        });
    }

    // ── Manual WebsiteSlug configuration (preserves original DomainName separately) ──
    // PATCH: api/websites/{id}/slug
    [HttpPatch("{id:int}/slug")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpdateSlug(int id, [FromBody] UpdateWebsiteSlugDto dto, CancellationToken ct)
    {
        var website = await _context.Websites.FindAsync(new object[] { id }, ct);
        if (website == null)
            return NotFound(new { message = "Website not found." });

        if (!_currentUser.OwnsRecord(website.OwnerUserId, website.OwnerFirebaseUid))
            return Forbid();

        var normalized = _slugService.NormalizeSlug(dto.WebsiteSlug);
        if (!_slugService.IsValidSlug(normalized))
        {
            return BadRequest(new
            {
                message = _slugService.IsReserved(normalized)
                    ? "This website slug is reserved by the system."
                    : "Invalid website slug. Use 2-50 lowercase letters, numbers, and hyphens."
            });
        }

        var duplicate = await _context.Websites.AnyAsync(w => w.WebsiteSlug == normalized && w.Id != id, ct);
        if (duplicate)
            return Conflict(new { message = "That website slug is already in use." });

        website.WebsiteSlug = normalized;
        website.NormalizedSubdomain = normalized;
        website.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(ct);

        return Ok(new
        {
            success = true,
            websiteId = website.Id,
            websiteSlug = website.WebsiteSlug,
            primaryDomain = website.DomainName
        });
    }

    // GET: api/websites
    [HttpGet]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> GetWebsites(CancellationToken ct)
    {
        var websites = await _context.Websites.AsNoTracking().OrderByDescending(w => w.CreatedAt).ToListAsync(ct);
        return Ok(websites);
    }

    // GET: api/websites/my-site
    [HttpGet("my-site")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetMySite(CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var uid = _currentUser.FirebaseUid;
        var site = await _context.Websites.AsNoTracking().FirstOrDefaultAsync(w =>
            (userId.HasValue && w.OwnerUserId == userId.Value) ||
            (uid != null && w.OwnerFirebaseUid == uid), ct);
        return Ok(site);
    }

    // GET: api/websites/resolve/{identifier}
    [HttpGet("resolve/{identifier}")]
    [AllowAnonymous]
    public async Task<IActionResult> Resolve(string identifier, CancellationToken ct)
        => await GetBySlug(identifier, ct);

    // GET: api/websites/check-availability?type=subdomain&identifier=acme&excludeId=1
    [HttpGet("check-availability")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CheckAvailability(
        [FromQuery] string type,
        [FromQuery] string identifier,
        [FromQuery] int? excludeId,
        CancellationToken ct)
    {
        if (type == "custom-domain")
        {
            var normDom = NormalizeDomain(identifier);
            if (string.IsNullOrWhiteSpace(normDom))
                return Ok(new { available = false, reason = "Invalid domain." });

            var exists = await _context.Websites.AnyAsync(
                w => w.NormalizedDomain == normDom && (!excludeId.HasValue || w.Id != excludeId.Value), ct);
            return Ok(new { available = !exists, reason = exists ? "That domain is already registered." : null });
        }

        var normSlug = _slugService.NormalizeSlug(identifier);
        if (!_slugService.IsValidSlug(normSlug))
        {
            return Ok(new
            {
                available = false,
                reason = _slugService.IsReserved(normSlug)
                    ? "This website slug is reserved by the system."
                    : "Invalid slug. Use 2-50 lowercase letters, numbers, and hyphens."
            });
        }

        var slugTaken = await _context.Websites.AnyAsync(
            w => (w.WebsiteSlug == normSlug || w.NormalizedSubdomain == normSlug) &&
                 (!excludeId.HasValue || w.Id != excludeId.Value), ct);

        return Ok(new
        {
            available = !slugTaken,
            reason = slugTaken ? "This website slug is already in use." : null
        });
    }

    // POST: api/websites
    [HttpPost]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CreateWebsite([FromBody] UpsertWebsiteDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);

        string slug;
        if (!string.IsNullOrWhiteSpace(dto.WebsiteSlug))
        {
            slug = _slugService.NormalizeSlug(dto.WebsiteSlug);
            if (!_slugService.IsValidSlug(slug))
                return BadRequest(new { message = "Invalid or reserved website slug." });
            if (await _context.Websites.AnyAsync(w => w.WebsiteSlug == slug, ct))
                return Conflict(new { message = "That website slug is already in use." });
        }
        else
        {
            var derived = _slugService.DeriveSlugFromDomainOrName(dto.DomainName, dto.BusinessName);
            slug = await _slugService.EnsureUniqueSlugAsync(derived, null, ct);
        }

        var normDom = string.IsNullOrWhiteSpace(dto.DomainName) ? null : NormalizeDomain(dto.DomainName);
        if (normDom != null && await _context.Websites.AnyAsync(w => w.NormalizedDomain == normDom, ct))
            return Conflict(new { message = "That domain is already registered." });

        var website = new Website
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            ProjectRequestId = dto.ProjectRequestId,
            BusinessName = dto.BusinessName.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            TemplateName = dto.TemplateName.Trim(),
            PrimaryColor = dto.PrimaryColor.Trim(),
            DomainName = dto.DomainName.Trim(),
            WebsiteSlug = slug,
            SiteType = dto.SiteType.Trim(),
            Subdomain = dto.Subdomain?.Trim() ?? slug,
            NormalizedSubdomain = slug,
            NormalizedDomain = normDom,
            Status = dto.Status.Trim(),
            DomainStatus = dto.DomainStatus.Trim(),
            IsPublished = dto.IsPublished,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Websites.Add(website);
        await _context.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetWebsite), new { id = website.Id }, website);
    }

    // PUT: api/websites/{id}
    [HttpPut("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> UpdateWebsite(int id, [FromBody] UpsertWebsiteDto dto, CancellationToken ct)
    {
        var website = await _context.Websites.FindAsync(new object[] { id }, ct);
        if (website == null)
            return NotFound();

        if (!_currentUser.OwnsRecord(website.OwnerUserId, website.OwnerFirebaseUid))
            return Forbid();

        if (!string.IsNullOrWhiteSpace(dto.WebsiteSlug))
        {
            var normSlug = _slugService.NormalizeSlug(dto.WebsiteSlug);
            if (!_slugService.IsValidSlug(normSlug))
                return BadRequest(new { message = "Invalid or reserved website slug." });
            if (await _context.Websites.AnyAsync(w => w.WebsiteSlug == normSlug && w.Id != id, ct))
                return Conflict(new { message = "That website slug is already in use." });
            website.WebsiteSlug = normSlug;
            website.NormalizedSubdomain = normSlug;
        }

        var normDom = string.IsNullOrWhiteSpace(dto.DomainName) ? null : NormalizeDomain(dto.DomainName);
        if (normDom != null && await _context.Websites.AnyAsync(w => w.NormalizedDomain == normDom && w.Id != id, ct))
            return Conflict(new { message = "That domain is already registered." });

        website.BusinessName = dto.BusinessName.Trim();
        website.BusinessType = dto.BusinessType.Trim();
        website.TemplateName = dto.TemplateName.Trim();
        website.PrimaryColor = dto.PrimaryColor.Trim();
        website.DomainName = dto.DomainName.Trim();
        website.SiteType = dto.SiteType.Trim();
        website.Subdomain = dto.Subdomain?.Trim();
        website.NormalizedDomain = normDom;
        website.Status = dto.Status.Trim();
        website.DomainStatus = dto.DomainStatus.Trim();
        website.IsPublished = dto.IsPublished;
        website.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(ct);
        return Ok(website);
    }

    // GET: api/websites/1
    [HttpGet("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetWebsite(int id, CancellationToken ct)
    {
        var website = await _context.Websites.AsNoTracking().FirstOrDefaultAsync(w => w.Id == id, ct);
        if (website == null)
            return NotFound();

        if (!_currentUser.OwnsRecord(website.OwnerUserId, website.OwnerFirebaseUid))
            return Forbid();

        return Ok(website);
    }

    private async Task<Website?> FindWebsiteBySlugAsync(string normalizedSlug, CancellationToken ct)
    {
        return await _context.Websites
            .AsNoTracking()
            .Include(w => w.ProjectRequest)
            .FirstOrDefaultAsync(w => w.WebsiteSlug == normalizedSlug || w.NormalizedSubdomain == normalizedSlug, ct);
    }

    private static string ResolveEffectiveStatus(Website website)
    {
        return !string.IsNullOrWhiteSpace(website.ProjectRequest?.Status)
            ? website.ProjectRequest.Status
            : website.Status;
    }

    private bool IsPubliclyAccessible(Website website, string effectiveStatus)
    {
        // Dual-gate check: BOTH publication state AND permitted project status must pass
        return website.IsPublished && _slugService.IsStatusPubliclyPermitted(effectiveStatus);
    }

    private static PublicWebsiteSummaryDto MapPublicSummary(Website website, string effectiveStatus) => new()
    {
        WebsiteId = website.Id,
        ProjectRequestId = website.ProjectRequestId,
        BusinessName = website.BusinessName,
        BusinessType = website.BusinessType,
        WebsiteSlug = website.WebsiteSlug ?? website.NormalizedSubdomain ?? string.Empty,
        PrimaryDomain = !string.IsNullOrWhiteSpace(website.ProjectRequest?.PrimaryDomain)
            ? website.ProjectRequest.PrimaryDomain
            : website.DomainName,
        TemplateName = website.TemplateName,
        PrimaryColor = website.PrimaryColor,
        Status = effectiveStatus,
        IsPublished = website.IsPublished
    };

    private static string NormalizeDomain(string value)
    {
        var norm = value.Trim().ToLowerInvariant();
        if (norm.StartsWith("https://")) norm = norm[8..];
        else if (norm.StartsWith("http://")) norm = norm[7..];
        var slashIdx = norm.IndexOf('/');
        if (slashIdx >= 0) norm = norm[..slashIdx];
        return norm;
    }
}
