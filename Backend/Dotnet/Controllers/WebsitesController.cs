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

    public WebsitesController(AppDbContext context, ICurrentUserService currentUser)
    {
        _context = context;
        _currentUser = currentUser;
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
    {
        var norm = identifier.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(norm))
            return NotFound();

        var site = await _context.Websites.AsNoTracking()
            .FirstOrDefaultAsync(w => w.NormalizedSubdomain == norm || w.NormalizedDomain == norm, ct);

        if (site == null)
            return NotFound(new { message = "Website not found." });

        return Ok(site);
    }

    // GET: api/websites/check-availability?type=subdomain&identifier=acme&excludeId=1
    [HttpGet("check-availability")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CheckAvailability(
        [FromQuery] string type,
        [FromQuery] string identifier,
        [FromQuery] int? excludeId,
        CancellationToken ct)
    {
        var norm = NormalizeIdentifier(identifier, type);
        if (string.IsNullOrWhiteSpace(norm))
            return Ok(new { available = false, reason = "Invalid identifier." });

        var exists = type == "custom-domain"
            ? await _context.Websites.AnyAsync(w => w.NormalizedDomain == norm && (!excludeId.HasValue || w.Id != excludeId.Value), ct)
            : await _context.Websites.AnyAsync(w => w.NormalizedSubdomain == norm && (!excludeId.HasValue || w.Id != excludeId.Value), ct);

        return Ok(new
        {
            available = !exists,
            reason = exists ? "This identifier is already in use." : null
        });
    }

    // POST: api/websites
    [HttpPost]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CreateWebsite([FromBody] UpsertWebsiteDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var normSub = string.IsNullOrWhiteSpace(dto.Subdomain) ? null : NormalizeIdentifier(dto.Subdomain, "subdomain");
        var normDom = string.IsNullOrWhiteSpace(dto.DomainName) ? null : NormalizeIdentifier(dto.DomainName, "custom-domain");

        if (normSub != null && await _context.Websites.AnyAsync(w => w.NormalizedSubdomain == normSub, ct))
            return Conflict(new { message = "That subdomain is already in use." });
        if (normDom != null && await _context.Websites.AnyAsync(w => w.NormalizedDomain == normDom, ct))
            return Conflict(new { message = "That domain is already registered." });

        var website = new Website
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            BusinessName = dto.BusinessName.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            TemplateName = dto.TemplateName.Trim(),
            PrimaryColor = dto.PrimaryColor.Trim(),
            DomainName = dto.DomainName.Trim(),
            SiteType = dto.SiteType.Trim(),
            Subdomain = dto.Subdomain?.Trim(),
            NormalizedSubdomain = normSub,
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

        var normSub = string.IsNullOrWhiteSpace(dto.Subdomain) ? null : NormalizeIdentifier(dto.Subdomain, "subdomain");
        var normDom = string.IsNullOrWhiteSpace(dto.DomainName) ? null : NormalizeIdentifier(dto.DomainName, "custom-domain");

        if (normSub != null && await _context.Websites.AnyAsync(w => w.NormalizedSubdomain == normSub && w.Id != id, ct))
            return Conflict(new { message = "That subdomain is already in use." });
        if (normDom != null && await _context.Websites.AnyAsync(w => w.NormalizedDomain == normDom && w.Id != id, ct))
            return Conflict(new { message = "That domain is already registered." });

        website.BusinessName = dto.BusinessName.Trim();
        website.BusinessType = dto.BusinessType.Trim();
        website.TemplateName = dto.TemplateName.Trim();
        website.PrimaryColor = dto.PrimaryColor.Trim();
        website.DomainName = dto.DomainName.Trim();
        website.SiteType = dto.SiteType.Trim();
        website.Subdomain = dto.Subdomain?.Trim();
        website.NormalizedSubdomain = normSub;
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

    private static string NormalizeIdentifier(string value, string type)
    {
        var norm = value.Trim().ToLowerInvariant();
        if (norm.StartsWith("https://")) norm = norm[8..];
        else if (norm.StartsWith("http://")) norm = norm[7..];
        var slashIdx = norm.IndexOf('/');
        if (slashIdx >= 0) norm = norm[..slashIdx];
        if (type != "custom-domain")
            norm = new string(norm.Where(c => (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-').ToArray());
        return norm;
    }
}
