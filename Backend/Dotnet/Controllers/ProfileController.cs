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
[Authorize(Policy = "NotRestricted")]
public class ProfileController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public ProfileController(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<IActionResult> GetProfile(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        return Ok(new AuthUserResponseDto
        {
            Id = user.Id,
            GoogleSubjectId = user.GoogleSubjectId,
            FirebaseUid = user.FirebaseUid,
            Email = user.Email,
            EmailVerified = user.EmailVerified,
            DisplayName = user.DisplayName,
            Phone = user.Phone,
            PhotoUrl = user.PhotoUrl,
            ContactAddress = user.ContactAddress,
            AuthProvider = user.AuthProvider,
            Status = user.Status,
            IsAdmin = user.IsAdmin,
            IsSuperAdmin = user.IsSuperAdmin,
            IsRestricted = user.IsRestricted,
            SectionPermissionsJson = user.SectionPermissionsJson,
            ProfileDataJson = user.ProfileDataJson,
            LastLoginAt = user.LastLoginAt
        });
    }

    [HttpPut]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);

        if (dto.DisplayName != null) user.DisplayName = dto.DisplayName.Trim();
        if (dto.Phone != null) user.Phone = dto.Phone.Trim();
        if (dto.PhotoUrl != null) user.PhotoUrl = dto.PhotoUrl.Trim();
        if (dto.ContactAddress != null) user.ContactAddress = dto.ContactAddress.Trim();
        if (dto.ProfileDataJson != null) user.ProfileDataJson = dto.ProfileDataJson;
        user.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(new { success = true, updatedAt = user.UpdatedAt });
    }

    // ── User Preferences (booking defaults + column preferences) ──

    [HttpGet("preferences")]
    public async Task<IActionResult> GetPreferences(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var pref = await _db.UserPreferences.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == user.Id, ct);
        return Ok(pref ?? new UserPreference { UserId = user.Id });
    }

    [HttpPut("preferences")]
    public async Task<IActionResult> UpdatePreferences([FromBody] UpdateUserPreferencesDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var pref = await _db.UserPreferences.FirstOrDefaultAsync(p => p.UserId == user.Id, ct);
        if (pref == null)
        {
            pref = new UserPreference { UserId = user.Id };
            _db.UserPreferences.Add(pref);
        }

        if (dto.DefaultBookingInfoJson != null) pref.DefaultBookingInfoJson = dto.DefaultBookingInfoJson;
        if (dto.ColumnPreferencesJson != null) pref.ColumnPreferencesJson = dto.ColumnPreferencesJson;
        if (dto.AdminColumnPreferencesJson != null) pref.AdminColumnPreferencesJson = dto.AdminColumnPreferencesJson;
        pref.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(pref);
    }

    // ── User Projects (owned strictly by authenticated user) ──

    [HttpGet("projects")]
    public async Task<IActionResult> GetMyProjects(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var items = await _db.UserProjects
            .AsNoTracking()
            .Where(p => p.OwnerUserId == user.Id)
            .OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt)
            .ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("projects")]
    public async Task<IActionResult> CreateProject([FromBody] UpsertUserProjectDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var project = new UserProject
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            Name = dto.Name.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            TemplateName = dto.TemplateName.Trim(),
            Status = dto.Status.Trim(),
            ProjectDataJson = dto.ProjectDataJson,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.UserProjects.Add(project);
        await _db.SaveChangesAsync(ct);
        return Ok(project);
    }

    [HttpPut("projects/{id:int}")]
    public async Task<IActionResult> UpdateProject(int id, [FromBody] UpsertUserProjectDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var project = await _db.UserProjects.FirstOrDefaultAsync(p => p.Id == id && p.OwnerUserId == user.Id, ct);
        if (project == null)
            return NotFound(new { message = "Project not found." });

        project.Name = dto.Name.Trim();
        project.BusinessType = dto.BusinessType.Trim();
        project.TemplateName = dto.TemplateName.Trim();
        project.Status = dto.Status.Trim();
        project.ProjectDataJson = dto.ProjectDataJson;
        project.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(project);
    }

    [HttpDelete("projects/{id:int}")]
    public async Task<IActionResult> DeleteProject(int id, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var project = await _db.UserProjects.FirstOrDefaultAsync(p => p.Id == id && p.OwnerUserId == user.Id, ct);
        if (project == null)
            return NotFound(new { message = "Project not found." });

        _db.UserProjects.Remove(project);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // ── Support Chats (owned strictly by authenticated user) ──

    [HttpGet("support-chats")]
    public async Task<IActionResult> GetMySupportChats(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var chats = await _db.SupportChats
            .AsNoTracking()
            .Where(c => c.OwnerUserId == user.Id)
            .OrderByDescending(c => c.UpdatedAt ?? c.CreatedAt)
            .ToListAsync(ct);
        return Ok(chats);
    }

    [HttpPost("support-chats")]
    public async Task<IActionResult> CreateSupportChat([FromBody] UpsertSupportChatDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var chat = new SupportChat
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            Subject = dto.Subject.Trim(),
            Status = dto.Status.Trim(),
            MessagesJson = dto.MessagesJson,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.SupportChats.Add(chat);
        await _db.SaveChangesAsync(ct);
        return Ok(chat);
    }

    [HttpPut("support-chats/{id:int}")]
    public async Task<IActionResult> UpdateSupportChat(int id, [FromBody] UpsertSupportChatDto dto, CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var chat = await _db.SupportChats.FirstOrDefaultAsync(c => c.Id == id && c.OwnerUserId == user.Id, ct);
        if (chat == null)
            return NotFound(new { message = "Support chat not found." });

        chat.Subject = dto.Subject.Trim();
        chat.Status = dto.Status.Trim();
        chat.MessagesJson = dto.MessagesJson;
        chat.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(chat);
    }

    [HttpDelete("support-chats")]
    public async Task<IActionResult> ClearMySupportChats(CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var chats = await _db.SupportChats.Where(c => c.OwnerUserId == user.Id).ToListAsync(ct);
        _db.SupportChats.RemoveRange(chats);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
