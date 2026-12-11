using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/agent-config")]
public class AgentConfigController : ControllerBase
{
    private readonly AppDbContext _db;

    public AgentConfigController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var config = await _db.AgentConfigs.AsNoTracking().FirstOrDefaultAsync(c => c.ConfigKey == "global", ct);
        return Ok(config ?? new AgentConfig { ConfigKey = "global", ConfigJson = "{}" });
    }

    [HttpPut]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Save([FromBody] UpsertAgentConfigDto dto, CancellationToken ct)
    {
        var config = await _db.AgentConfigs.FirstOrDefaultAsync(c => c.ConfigKey == "global", ct);
        if (config == null)
        {
            config = new AgentConfig { ConfigKey = "global" };
            _db.AgentConfigs.Add(config);
        }

        config.ConfigJson = dto.ConfigJson;
        config.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(config);
    }
}
