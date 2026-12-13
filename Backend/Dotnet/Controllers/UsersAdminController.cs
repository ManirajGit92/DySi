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
[Route("api/admin/users")]
[Authorize(Policy = "SuperAdmin")]
public class UsersAdminController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public UsersAdminController(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllUsers(CancellationToken ct)
    {
        var users = await _db.Users
            .AsNoTracking()
            .OrderByDescending(u => u.LastLoginAt ?? u.CreatedAt)
            .Select(u => new AuthUserResponseDto
            {
                Id = u.Id,
                GoogleSubjectId = u.GoogleSubjectId,
                FirebaseUid = u.FirebaseUid,
                Email = u.Email,
                EmailVerified = u.EmailVerified,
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
                LastLoginAt = u.LastLoginAt
            })
            .ToListAsync(ct);

        return Ok(users);
    }

    [HttpPost("grant-admin")]
    public async Task<IActionResult> GrantAdmin([FromBody] UpdateUserRoleDto dto, CancellationToken ct)
        => await UpdateUserFlagAsync(dto.Email, "grant_admin", u => u.IsAdmin = true, ct);

    [HttpPost("remove-admin")]
    public async Task<IActionResult> RemoveAdmin([FromBody] UpdateUserRoleDto dto, CancellationToken ct)
        => await UpdateUserFlagAsync(dto.Email, "remove_admin", u => u.IsAdmin = false, ct);

    [HttpPost("grant-super-admin")]
    public async Task<IActionResult> GrantSuperAdmin([FromBody] UpdateUserRoleDto dto, CancellationToken ct)
        => await UpdateUserFlagAsync(dto.Email, "grant_super_admin", u => { u.IsSuperAdmin = true; u.IsAdmin = true; }, ct);

    [HttpPost("remove-super-admin")]
    public async Task<IActionResult> RemoveSuperAdmin([FromBody] UpdateUserRoleDto dto, CancellationToken ct)
    {
        if (string.Equals(dto.Email.Trim(), _currentUser.Email, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { message = "You cannot remove your own Super Admin role." });

        return await UpdateUserFlagAsync(dto.Email, "remove_super_admin", u => u.IsSuperAdmin = false, ct);
    }

    [HttpPost("restrict")]
    public async Task<IActionResult> RestrictUser([FromBody] UpdateUserRoleDto dto, CancellationToken ct)
        => await UpdateUserFlagAsync(dto.Email, "restrict_access", u => { u.IsRestricted = true; u.Status = "restricted"; }, ct);

    [HttpPost("allow")]
    public async Task<IActionResult> AllowUser([FromBody] UpdateUserRoleDto dto, CancellationToken ct)
        => await UpdateUserFlagAsync(dto.Email, "allow_access", u => { u.IsRestricted = false; u.Status = "active"; }, ct);

    [HttpPut("section-permissions")]
    public async Task<IActionResult> UpdateSectionPermissions([FromBody] UpdateSectionPermissionsDto dto, CancellationToken ct)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user == null)
            return NotFound(new { message = "User not found." });

        user.SectionPermissionsJson = JsonSerializer.Serialize(dto.Sections);
        user.UpdatedAt = DateTime.UtcNow;

        _db.AccessControlLogs.Add(new AccessControlLog
        {
            TargetEmail = email,
            Action = "update_sections_visibility",
            PerformedBy = _currentUser.Email ?? _currentUser.FirebaseUid ?? "system",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync(ct);
        return Ok(new { success = true, email, sections = dto.Sections });
    }

    [HttpGet("access-logs")]
    public async Task<IActionResult> GetAccessLogs(CancellationToken ct)
    {
        var logs = await _db.AccessControlLogs
            .AsNoTracking()
            .OrderByDescending(l => l.CreatedAt)
            .Take(200)
            .ToListAsync(ct);

        return Ok(logs);
    }

    private async Task<IActionResult> UpdateUserFlagAsync(string rawEmail, string action, Action<AppUser> mutate, CancellationToken ct)
    {
        var email = rawEmail.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user == null)
            return NotFound(new { message = "User not found." });

        mutate(user);
        user.UpdatedAt = DateTime.UtcNow;

        _db.AccessControlLogs.Add(new AccessControlLog
        {
            TargetEmail = email,
            Action = action,
            PerformedBy = _currentUser.Email ?? _currentUser.FirebaseUid ?? "system",
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync(ct);
        return Ok(new { success = true, email, action });
    }
}
