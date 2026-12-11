using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AuthController : ControllerBase
{
    private readonly ICurrentUserService _currentUser;

    public AuthController(ICurrentUserService currentUser)
    {
        _currentUser = currentUser;
    }

    // POST: api/auth/sync
    [HttpPost("sync")]
    public async Task<ActionResult<AuthUserResponseDto>> Sync(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        return Ok(Map(user));
    }

    // GET: api/auth/me
    [HttpGet("me")]
    public async Task<ActionResult<AuthUserResponseDto>> Me(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        return Ok(Map(user));
    }

    private static AuthUserResponseDto Map(AppUser u) => new()
    {
        Id = u.Id,
        FirebaseUid = u.FirebaseUid,
        Email = u.Email,
        DisplayName = u.DisplayName,
        Phone = u.Phone,
        PhotoUrl = u.PhotoUrl,
        ContactAddress = u.ContactAddress,
        AuthProvider = u.AuthProvider,
        Status = u.Status,
        IsAdmin = u.IsAdmin,
        IsSuperAdmin = u.IsSuperAdmin,
        IsRestricted = u.IsRestricted,
        SectionPermissionsJson = u.SectionPermissionsJson,
        ProfileDataJson = u.ProfileDataJson,
        LastLoginAt = u.LastLoginAt
    };
}
