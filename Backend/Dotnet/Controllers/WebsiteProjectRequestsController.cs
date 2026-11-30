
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
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return Ok(projects);
    }
}
