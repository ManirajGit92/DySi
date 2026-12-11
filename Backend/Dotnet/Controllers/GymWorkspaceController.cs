using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/gym/workspace")]
[Authorize(Policy = "NotRestricted")]
public class GymWorkspaceController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public GymWorkspaceController(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<IActionResult> GetMine(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var workspace = await _db.GymMemberWorkspaces.AsNoTracking()
            .FirstOrDefaultAsync(w => w.OwnerFirebaseUid == user.FirebaseUid, ct);

        if (workspace == null)
            return NotFound();

        return Ok(workspace);
    }

    [HttpPut]
    public async Task<IActionResult> SaveMine([FromBody] UpsertGymWorkspaceDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var workspace = await _db.GymMemberWorkspaces
            .FirstOrDefaultAsync(w => w.OwnerFirebaseUid == user.FirebaseUid, ct);

        if (workspace == null)
        {
            workspace = new GymMemberWorkspace
            {
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                CreatedAt = DateTime.UtcNow
            };
            _db.GymMemberWorkspaces.Add(workspace);
        }

        workspace.WorkspaceJson = dto.WorkspaceJson;
        workspace.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(workspace);
    }
}
