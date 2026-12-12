using System.Security.Claims;
using Dysi.Api.Data;
using Dysi.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Services;

public interface ICurrentUserService
{
    bool IsAuthenticated { get; }
    int? UserId { get; }
    string? GoogleSubjectId { get; }
    string? FirebaseUid { get; }
    string? Email { get; }
    string? DisplayName { get; }
    string? PhotoUrl { get; }
    bool IsAdmin { get; }
    bool IsSuperAdmin { get; }
    bool IsRestricted { get; }
    bool OwnsRecord(int? ownerUserId, string? ownerFirebaseUid);
    Task<AppUser?> GetCurrentUserAsync(CancellationToken ct = default);
    Task<AppUser> GetOrCreateCurrentUserAsync(CancellationToken ct = default);
}

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly AppDbContext _db;

    public CurrentUserService(
        IHttpContextAccessor httpContextAccessor,
        AppDbContext db)
    {
        _httpContextAccessor = httpContextAccessor;
        _db = db;
    }

    private ClaimsPrincipal? Principal => _httpContextAccessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true && UserId.HasValue;

    public int? UserId
    {
        get
        {
            var raw = Principal?.FindFirstValue("dysi_uid")
                ?? Principal?.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? Principal?.FindFirstValue("sub");
            return int.TryParse(raw, out var id) ? id : null;
        }
    }

    public string? GoogleSubjectId => Principal?.FindFirstValue("google_sub");

    public string? FirebaseUid => Principal?.FindFirstValue("firebase_uid");

    public string? Email =>
        (Principal?.FindFirstValue(ClaimTypes.Email)
         ?? Principal?.FindFirstValue("email"))?.Trim().ToLowerInvariant();

    public string? DisplayName =>
        Principal?.FindFirstValue("name")
        ?? Principal?.FindFirstValue(ClaimTypes.Name);

    public string? PhotoUrl => Principal?.FindFirstValue("picture");

    public bool IsSuperAdmin => Principal?.IsInRole("SuperAdmin") == true;

    public bool IsAdmin => IsSuperAdmin || Principal?.IsInRole("Admin") == true;

    public bool IsRestricted => string.Equals(Principal?.FindFirstValue("dysi:restricted"), "true", StringComparison.OrdinalIgnoreCase);

    public bool OwnsRecord(int? ownerUserId, string? ownerFirebaseUid)
    {
        if (IsSuperAdmin) return true;
        if (UserId.HasValue && ownerUserId.HasValue && ownerUserId.Value == UserId.Value)
            return true;
        if (!string.IsNullOrWhiteSpace(FirebaseUid) &&
            !string.IsNullOrWhiteSpace(ownerFirebaseUid) &&
            string.Equals(ownerFirebaseUid, FirebaseUid, StringComparison.Ordinal))
            return true;
        return false;
    }

    public async Task<AppUser?> GetCurrentUserAsync(CancellationToken ct = default)
    {
        if (!UserId.HasValue)
            return null;

        return await _db.Users.FirstOrDefaultAsync(u => u.Id == UserId.Value, ct);
    }

    public async Task<AppUser> GetOrCreateCurrentUserAsync(CancellationToken ct = default)
    {
        var user = await GetCurrentUserAsync(ct);
        if (user == null)
            throw new UnauthorizedAccessException("Authenticated user not found.");
        return user;
    }
}
