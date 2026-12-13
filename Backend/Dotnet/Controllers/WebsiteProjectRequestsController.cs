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
public class WebsiteProjectRequestsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ICurrentUserService _currentUser;
    private readonly IWebsiteSlugService _slugService;

    public WebsiteProjectRequestsController(
        AppDbContext context,
        ICurrentUserService currentUser,
        IWebsiteSlugService slugService)
    {
        _context = context;
        _currentUser = currentUser;
        _slugService = slugService;
    }

    // POST: api/WebsiteProjectRequests
    [HttpPost]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Create(
        [FromBody] CreateWebsiteProjectRequestDto dto,
        CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);

        var project = new WebsiteProjectRequest
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            FullName = dto.FullName.Trim(),
            EmailAddress = dto.EmailAddress.Trim(),
            PhoneNumber = dto.PhoneNumber.Trim(),
            ContactAddress = dto.ContactAddress?.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            PrimaryDomain = dto.PrimaryDomain?.Trim(),
            ExpectedCompletionDate = dto.ExpectedCompletionDate,
            ProjectBudget = dto.ProjectBudget,
            ProjectDescription = dto.ProjectDescription.Trim(),
            AlternativeDomains = dto.AlternativeDomains
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Select(x => new WebsiteProjectAlternativeDomain
                {
                    DomainName = x.Trim()
                })
                .ToList()
        };

        _context.WebsiteProjectRequests.Add(project);
        await _context.SaveChangesAsync(ct);

        return CreatedAtAction(
            nameof(GetById),
            new { id = project.Id },
            new
            {
                success = true,
                message = "Project requirement saved successfully.",
                projectId = project.Id
            });
    }

    // GET: api/WebsiteProjectRequests/my
    [HttpGet("my")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetMine(CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var uid = _currentUser.FirebaseUid;
        var email = _currentUser.Email;

        var projects = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .Where(x =>
                (userId.HasValue && x.OwnerUserId == userId.Value) ||
                (uid != null && x.OwnerFirebaseUid == uid) ||
                (x.OwnerUserId == null && x.OwnerFirebaseUid == null && email != null && x.EmailAddress.ToLower() == email))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

        return Ok(projects);
    }

    // GET: api/WebsiteProjectRequests/1
    [HttpGet("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        if (!_currentUser.OwnsRecord(project.OwnerUserId, project.OwnerFirebaseUid))
        {
            return Forbid();
        }

        return Ok(project);
    }

    // GET: api/WebsiteProjectRequests
    [HttpGet]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var projects = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

        return Ok(projects);
    }

    // PATCH: api/WebsiteProjectRequests/1/status
    [HttpPatch("{id:int}/status")]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdateProjectStatusDto dto,
        CancellationToken ct)
    {
        var allowedStatuses = new[]
        {
            "New", "Draft", "Pending", "Under Review", "In Progress", "Completed", "Rejected", "Cancelled"
        };
        if (!allowedStatuses.Contains(dto.Status))
        {
            return BadRequest(new
            {
                message = "Invalid status. Allowed values: New, Draft, Pending, Under Review, In Progress, Completed, Rejected, Cancelled."
            });
        }

        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        project.Status = dto.Status;
        project.UpdatedAt = DateTime.UtcNow;

        // Sync or provision linked Website record when status becomes In Progress / Completed
        var linkedWebsite = await _context.Websites.FirstOrDefaultAsync(w => w.ProjectRequestId == project.Id, ct);
        var isPermitted = _slugService.IsStatusPubliclyPermitted(dto.Status);

        if (isPermitted)
        {
            if (linkedWebsite == null)
            {
                var baseSlug = _slugService.DeriveSlugFromDomainOrName(project.PrimaryDomain, project.FullName);
                var uniqueSlug = await _slugService.EnsureUniqueSlugAsync(baseSlug, null, ct);
                linkedWebsite = new Website
                {
                    ProjectRequestId = project.Id,
                    OwnerUserId = project.OwnerUserId,
                    OwnerFirebaseUid = project.OwnerFirebaseUid,
                    BusinessName = !string.IsNullOrWhiteSpace(project.Title) ? project.Title : project.FullName,
                    BusinessType = project.BusinessType,
                    DomainName = project.PrimaryDomain ?? string.Empty,
                    WebsiteSlug = uniqueSlug,
                    Subdomain = uniqueSlug,
                    NormalizedSubdomain = uniqueSlug,
                    SiteType = "subdomain",
                    Status = dto.Status,
                    DomainStatus = "ACTIVE",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                _context.Websites.Add(linkedWebsite);
            }
            else
            {
                linkedWebsite.Status = dto.Status;
                linkedWebsite.UpdatedAt = DateTime.UtcNow;
            }
        }
        else if (linkedWebsite != null)
        {
            linkedWebsite.Status = dto.Status;
            linkedWebsite.IsPublished = false;
            linkedWebsite.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync(ct);

        return Ok(new
        {
            success = true,
            id = project.Id,
            status = project.Status,
            updatedAt = project.UpdatedAt,
            websiteId = linkedWebsite?.Id,
            websiteSlug = linkedWebsite?.WebsiteSlug,
            isPublished = linkedWebsite?.IsPublished
        });
    }

    // PATCH: api/WebsiteProjectRequests/1/assign
    [HttpPatch("{id:int}/assign")]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> AssignProject(
        int id,
        [FromBody] AssignProjectDto dto,
        CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        project.AssignedTo = string.IsNullOrWhiteSpace(dto.AssignedTo)
            ? null
            : dto.AssignedTo.Trim();
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(ct);

        return Ok(new
        {
            success = true,
            id = project.Id,
            assignedTo = project.AssignedTo,
            updatedAt = project.UpdatedAt
        });
    }

    // POST: api/WebsiteProjectRequests/1/comments
    [HttpPost("{id:int}/comments")]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> AddComment(
        int id,
        [FromBody] AddProjectCommentDto dto,
        CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        var comment = new WebsiteProjectComment
        {
            ProjectRequestId = id,
            AuthorName = string.IsNullOrWhiteSpace(dto.AuthorName) ? (_currentUser.DisplayName ?? "Admin") : dto.AuthorName.Trim(),
            AuthorEmail = _currentUser.Email ?? dto.AuthorEmail?.Trim(),
            CommentText = dto.CommentText.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.WebsiteProjectComments.Add(comment);
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(ct);

        return Ok(comment);
    }

    // DELETE: api/WebsiteProjectRequests/1
    [HttpDelete("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
            return NotFound(new { message = "Project requirement not found." });

        if (!_currentUser.OwnsRecord(project.OwnerUserId, project.OwnerFirebaseUid))
        {
            return Forbid();
        }

        _context.WebsiteProjectRequests.Remove(project);
        await _context.SaveChangesAsync(ct);
        return NoContent();
    }
}
