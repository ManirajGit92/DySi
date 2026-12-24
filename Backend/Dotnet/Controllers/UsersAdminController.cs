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

    [HttpGet("projects")]
    public async Task<IActionResult> GetAllProjects(CancellationToken ct)
    {
        var sites = await _db.Websites
            .AsNoTracking()
            .Include(w => w.OwnerUser)
            .Include(w => w.ProjectRequest)
            .OrderByDescending(w => w.UpdatedAt ?? w.CreatedAt)
            .ToListAsync(ct);

        var items = sites.Select(w => new
        {
            websiteId = w.Id,
            projectId = w.ProjectRequestId ?? w.Id,
            projectRequestId = w.ProjectRequestId,
            userName = !string.IsNullOrWhiteSpace(w.OwnerUser?.DisplayName)
                ? w.OwnerUser.DisplayName
                : (!string.IsNullOrWhiteSpace(w.ProjectRequest?.FullName)
                    ? w.ProjectRequest.FullName
                    : (w.OwnerUser?.Email ?? "DySi User")),
            userEmail = w.OwnerUser?.Email ?? w.ProjectRequest?.EmailAddress ?? string.Empty,
            projectName = !string.IsNullOrWhiteSpace(w.BusinessName)
                ? w.BusinessName
                : (w.ProjectRequest?.Title ?? "Untitled Project"),
            actualDomain = !string.IsNullOrWhiteSpace(w.ProjectRequest?.PrimaryDomain)
                ? w.ProjectRequest.PrimaryDomain
                : w.DomainName,
            dysiSlug = w.WebsiteSlug ?? w.NormalizedSubdomain ?? string.Empty,
            businessType = w.BusinessType,
            status = !string.IsNullOrWhiteSpace(w.ProjectRequest?.Status) ? w.ProjectRequest.Status : w.Status,
            isPublished = w.IsPublished,
            createdAt = w.CreatedAt,
            updatedAt = w.UpdatedAt ?? w.CreatedAt
        });

        return Ok(items);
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

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteUser(int id, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct);
        if (user == null)
            return NotFound(new { message = "User not found." });

        if (string.Equals(user.Email, "manirajmca.ac@gmail.com", StringComparison.OrdinalIgnoreCase) ||
            string.Equals(user.Email, _currentUser.Email, StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Cannot delete the default Super Admin or your own account." });
        }

        var targetEmail = user.Email;
        var strategy = _db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            var reqs = await _db.WebsiteProjectRequests
                .Where(r => r.OwnerUserId == user.Id || (user.FirebaseUid != null && r.OwnerFirebaseUid == user.FirebaseUid))
                .ToListAsync(ct);
            var reqIds = reqs.Select(r => r.Id).ToList();

            var sites = await _db.Websites
                .Where(w =>
                    w.OwnerUserId == user.Id ||
                    (user.FirebaseUid != null && w.OwnerFirebaseUid == user.FirebaseUid) ||
                    (w.ProjectRequestId.HasValue && reqIds.Contains(w.ProjectRequestId.Value)))
                .ToListAsync(ct);
            var siteIds = sites.Select(s => s.Id).ToList();
            var siteScopeKeys = siteIds.Select(sid => $"website:{sid}").ToList();

            if (siteIds.Count > 0)
            {
                var menus = await _db.WebsiteMenus.Where(m => m.WebsiteId.HasValue && siteIds.Contains(m.WebsiteId.Value)).ToListAsync(ct);
                _db.WebsiteMenus.RemoveRange(menus);

                var sections = await _db.WebsiteSections.Where(s => s.WebsiteId.HasValue && siteIds.Contains(s.WebsiteId.Value)).ToListAsync(ct);
                _db.WebsiteSections.RemoveRange(sections);

                var settings = await _db.WebsiteSettings.Where(s => (s.WebsiteId.HasValue && siteIds.Contains(s.WebsiteId.Value)) || siteScopeKeys.Contains(s.ScopeKey)).ToListAsync(ct);
                _db.WebsiteSettings.RemoveRange(settings);

                var history = await _db.ContentHistorySnapshots.Where(h => siteScopeKeys.Contains(h.ScopeKey)).ToListAsync(ct);
                _db.ContentHistorySnapshots.RemoveRange(history);

                var customPages = await _db.WebsiteCustomPages
                    .Where(p => (p.WebsiteId.HasValue && siteIds.Contains(p.WebsiteId.Value)) || p.OwnerUserId == user.Id)
                    .ToListAsync(ct);
                _db.WebsiteCustomPages.RemoveRange(customPages);

                _db.Websites.RemoveRange(sites);
            }

            if (reqs.Count > 0)
            {
                _db.WebsiteProjectRequests.RemoveRange(reqs);
            }

            var projects = await _db.UserProjects.Where(p => p.OwnerUserId == user.Id).ToListAsync(ct);
            _db.UserProjects.RemoveRange(projects);

            var chats = await _db.SupportChats.Where(c => c.OwnerUserId == user.Id).ToListAsync(ct);
            _db.SupportChats.RemoveRange(chats);

            _db.Users.Remove(user);

            _db.AccessControlLogs.Add(new AccessControlLog
            {
                TargetEmail = targetEmail,
                Action = "delete_user",
                PerformedBy = _currentUser.Email ?? _currentUser.FirebaseUid ?? "system",
                CreatedAt = DateTime.UtcNow
            });

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

        return NoContent();
    }

    [HttpDelete("access-logs/{id:int}")]
    public async Task<IActionResult> DeleteAccessLog(int id, CancellationToken ct)
    {
        var log = await _db.AccessControlLogs.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (log == null)
            return NotFound(new { message = "Audit log entry not found." });

        _db.AccessControlLogs.Remove(log);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("access-logs")]
    public async Task<IActionResult> ClearAccessLogs(CancellationToken ct)
    {
        var all = await _db.AccessControlLogs.ToListAsync(ct);
        _db.AccessControlLogs.RemoveRange(all);
        await _db.SaveChangesAsync(ct);
        return NoContent();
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
