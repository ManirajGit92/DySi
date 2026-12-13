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
        var now = DateTime.UtcNow;

        var cleanAltDomains = dto.AlternativeDomains
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var resolvedProjectName = !string.IsNullOrWhiteSpace(dto.ProjectName)
            ? dto.ProjectName.Trim()
            : (!string.IsNullOrWhiteSpace(dto.PrimaryDomain)
                ? dto.PrimaryDomain.Trim()
                : $"{dto.BusinessType.Trim()} Website");

        var initialStatus = string.Equals(dto.Status?.Trim(), "Draft", StringComparison.OrdinalIgnoreCase)
            ? "Draft"
            : "New";

        var project = new WebsiteProjectRequest
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            Title = resolvedProjectName,
            FullName = dto.FullName.Trim(),
            EmailAddress = dto.EmailAddress.Trim(),
            PhoneNumber = dto.PhoneNumber.Trim(),
            ContactAddress = dto.ContactAddress?.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            PrimaryDomain = dto.PrimaryDomain?.Trim(),
            ExpectedCompletionDate = dto.ExpectedCompletionDate,
            ProjectBudget = dto.ProjectBudget,
            ProjectDescription = dto.ProjectDescription.Trim(),
            Status = initialStatus,
            CreatedAt = now,
            UpdatedAt = now,
            AlternativeDomains = cleanAltDomains
                .Select(x => new WebsiteProjectAlternativeDomain
                {
                    DomainName = x
                })
                .ToList()
        };

        UserProject? userProject = null;
        var strategy = _context.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _context.Database.BeginTransactionAsync(ct);

            _context.WebsiteProjectRequests.Add(project);
            await _context.SaveChangesAsync(ct);

            userProject = new UserProject
            {
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                Name = resolvedProjectName,
                BusinessType = project.BusinessType,
                TemplateName = string.IsNullOrWhiteSpace(dto.TemplateName)
                    ? "Custom Website"
                    : dto.TemplateName.Trim(),
                Status = initialStatus == "Draft" ? "Draft" : "Planning",
                ProjectDataJson = JsonSerializer.Serialize(new
                {
                    projectRequestId = project.Id,
                    primaryDomain = project.PrimaryDomain,
                    description = project.ProjectDescription,
                    expectedCompletionDate = project.ExpectedCompletionDate,
                    projectBudget = project.ProjectBudget,
                    alternativeDomains = cleanAltDomains
                }),
                CreatedAt = now,
                UpdatedAt = now
            };

            _context.UserProjects.Add(userProject);
            await _context.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

        return CreatedAtAction(
            nameof(GetById),
            new { id = project.Id },
            new
            {
                success = true,
                message = "Project requirement saved successfully.",
                projectId = project.Id,
                userProjectId = userProject?.Id,
                projectName = project.Title
            });
    }

    // PUT: api/WebsiteProjectRequests/1
    [HttpPut("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateWebsiteProjectRequestDto dto,
        CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments)
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        if (!_currentUser.OwnsRecord(project.OwnerUserId, project.OwnerFirebaseUid))
        {
            return Forbid();
        }

        var now = DateTime.UtcNow;
        var cleanAltDomains = dto.AlternativeDomains
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (!string.IsNullOrWhiteSpace(dto.ProjectName))
        {
            project.Title = dto.ProjectName.Trim();
        }
        else if (string.IsNullOrWhiteSpace(project.Title))
        {
            project.Title = !string.IsNullOrWhiteSpace(dto.PrimaryDomain)
                ? dto.PrimaryDomain.Trim()
                : $"{dto.BusinessType.Trim()} Website";
        }

        if (!string.IsNullOrWhiteSpace(dto.FullName)) project.FullName = dto.FullName.Trim();
        if (!string.IsNullOrWhiteSpace(dto.EmailAddress)) project.EmailAddress = dto.EmailAddress.Trim();
        if (!string.IsNullOrWhiteSpace(dto.PhoneNumber)) project.PhoneNumber = dto.PhoneNumber.Trim();
        if (dto.ContactAddress != null) project.ContactAddress = dto.ContactAddress.Trim();

        project.BusinessType = dto.BusinessType.Trim();
        project.PrimaryDomain = dto.PrimaryDomain?.Trim();
        project.ExpectedCompletionDate = dto.ExpectedCompletionDate;
        project.ProjectBudget = dto.ProjectBudget;
        project.ProjectDescription = dto.ProjectDescription.Trim();

        if (!string.IsNullOrWhiteSpace(dto.Status))
        {
            var requestedStatus = dto.Status.Trim();
            if ((requestedStatus.Equals("Draft", StringComparison.OrdinalIgnoreCase) ||
                 requestedStatus.Equals("New", StringComparison.OrdinalIgnoreCase)) &&
                (project.Status.Equals("Draft", StringComparison.OrdinalIgnoreCase) ||
                 project.Status.Equals("New", StringComparison.OrdinalIgnoreCase)))
            {
                project.Status = requestedStatus.Equals("Draft", StringComparison.OrdinalIgnoreCase)
                    ? "Draft"
                    : "New";
            }
        }

        project.UpdatedAt = now;

        // Replace alternative domains
        _context.Set<WebsiteProjectAlternativeDomain>().RemoveRange(project.AlternativeDomains);
        project.AlternativeDomains = cleanAltDomains
            .Select(x => new WebsiteProjectAlternativeDomain
            {
                ProjectRequestId = project.Id,
                DomainName = x
            })
            .ToList();

        // Keep linked UserProject in sync if present
        if (project.OwnerUserId.HasValue)
        {
            var token = $"\"projectRequestId\":{project.Id}";
            var linkedUserProject = await _context.UserProjects
                .FirstOrDefaultAsync(
                    p => p.OwnerUserId == project.OwnerUserId.Value &&
                         p.ProjectDataJson != null &&
                         p.ProjectDataJson.Contains(token),
                    ct);

            if (linkedUserProject != null)
            {
                linkedUserProject.Name = project.Title ?? linkedUserProject.Name;
                linkedUserProject.BusinessType = project.BusinessType;
                if (!string.IsNullOrWhiteSpace(dto.TemplateName))
                {
                    linkedUserProject.TemplateName = dto.TemplateName.Trim();
                }
                if (project.Status == "Draft")
                {
                    linkedUserProject.Status = "Draft";
                }
                else if (linkedUserProject.Status == "Draft")
                {
                    linkedUserProject.Status = "Planning";
                }
                linkedUserProject.ProjectDataJson = JsonSerializer.Serialize(new
                {
                    projectRequestId = project.Id,
                    primaryDomain = project.PrimaryDomain,
                    description = project.ProjectDescription,
                    expectedCompletionDate = project.ExpectedCompletionDate,
                    projectBudget = project.ProjectBudget,
                    alternativeDomains = cleanAltDomains
                });
                linkedUserProject.UpdatedAt = now;
            }
        }

        await _context.SaveChangesAsync(ct);

        return Ok(project);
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
