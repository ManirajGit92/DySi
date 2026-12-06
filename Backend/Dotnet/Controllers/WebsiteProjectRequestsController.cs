
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebsiteProjectRequestsController : ControllerBase
{
    private readonly AppDbContext _context;

    public WebsiteProjectRequestsController(
        AppDbContext context)
    {
        _context = context;
    }

    // POST: api/WebsiteProjectRequests
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] CreateWebsiteProjectRequestDto dto)
    {
        var project = new WebsiteProjectRequest
        {
            FullName = dto.FullName,
            EmailAddress = dto.EmailAddress,
            PhoneNumber = dto.PhoneNumber,
            ContactAddress = dto.ContactAddress,
            BusinessType = dto.BusinessType,
            PrimaryDomain = dto.PrimaryDomain,
            ExpectedCompletionDate = dto.ExpectedCompletionDate,
            ProjectBudget = dto.ProjectBudget,
            ProjectDescription = dto.ProjectDescription,

            AlternativeDomains = dto.AlternativeDomains
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Select(x => new WebsiteProjectAlternativeDomain
                {
                    DomainName = x.Trim()
                })
                .ToList()
        };

        _context.WebsiteProjectRequests.Add(project);

        await _context.SaveChangesAsync();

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

    // GET: api/WebsiteProjectRequests/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var project = await _context.WebsiteProjectRequests
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .FirstOrDefaultAsync(x => x.Id == id);

        if (project == null)
        {
            return NotFound(new
            {
                message = "Project requirement not found."
            });
        }

        return Ok(project);
    }

    // GET: api/WebsiteProjectRequests
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var projects = await _context.WebsiteProjectRequests
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return Ok(projects);
    }

    // PATCH: api/WebsiteProjectRequests/1/status
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdateProjectStatusDto dto)
    {
        var allowedStatuses = new[] { "New", "Under Review", "In Progress", "Completed" };
        if (!allowedStatuses.Contains(dto.Status))
        {
            return BadRequest(new
            {
                message = "Invalid status. Allowed values: New, Under Review, In Progress, Completed."
            });
        }

        var project = await _context.WebsiteProjectRequests.FindAsync(id);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        project.Status = dto.Status;
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            id = project.Id,
            status = project.Status,
            updatedAt = project.UpdatedAt
        });
    }

    // PATCH: api/WebsiteProjectRequests/1/assign
    [HttpPatch("{id:int}/assign")]
    public async Task<IActionResult> AssignProject(
        int id,
        [FromBody] AssignProjectDto dto)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(id);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        project.AssignedTo = string.IsNullOrWhiteSpace(dto.AssignedTo)
            ? null
            : dto.AssignedTo.Trim();
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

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
    public async Task<IActionResult> AddComment(
        int id,
        [FromBody] AddProjectCommentDto dto)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(id);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        var comment = new WebsiteProjectComment
        {
            ProjectRequestId = id,
            AuthorName = dto.AuthorName.Trim(),
            AuthorEmail = dto.AuthorEmail?.Trim(),
            CommentText = dto.CommentText.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.WebsiteProjectComments.Add(comment);
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(comment);
    }
}
