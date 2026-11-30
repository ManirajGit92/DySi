using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DynamicWebsite.Api.Data;
using DynamicWebsite.Api.Models;

namespace DynamicWebsite.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebsitesController : ControllerBase
{
    private readonly AppDbContext _context;

    public WebsitesController(AppDbContext context)
    {
        _context = context;
    }

    // GET: api/websites
    [HttpGet]
    public async Task<IActionResult> GetWebsites()
    {
        var websites = await _context.Websites.ToListAsync();

        return Ok(websites);
    }

    // POST: api/websites
    [HttpPost]
    public async Task<IActionResult> CreateWebsite(
        Website website)
    {
        _context.Websites.Add(website);

        await _context.SaveChangesAsync();

        return Ok(website);
    }

    // GET: api/websites/1
    [HttpGet("{id}")]
    public async Task<IActionResult> GetWebsite(int id)
    {
        var website = await _context.Websites.FindAsync(id);

        if (website == null)
            return NotFound();

        return Ok(website);
    }
}