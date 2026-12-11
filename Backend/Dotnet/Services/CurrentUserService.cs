using System.Security.Claims;
using Dysi.Api.Data;
using Dysi.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Services;

public interface ICurrentUserService
{
    bool IsAuthenticated { get; }
    string? FirebaseUid { get; }
    string? Email { get; }
    string? DisplayName { get; }
    string? PhotoUrl { get; }
    bool IsAdmin { get; }
    bool IsSuperAdmin { get; }
    bool IsRestricted { get; }
    Task<AppUser?> GetCurrentUserAsync(CancellationToken ct = default);
    Task<AppUser> GetOrCreateCurrentUserAsync(CancellationToken ct = default);
}

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public CurrentUserService(
        IHttpContextAccessor httpContextAccessor,
        AppDbContext db,
        IConfiguration config)
    {
        _httpContextAccessor = httpContextAccessor;
        _db = db;
        _config = config;
    }

    private ClaimsPrincipal? Principal => _httpContextAccessor.HttpContext?.User;

    public bool IsAuthenticated => Principal?.Identity?.IsAuthenticated == true && !string.IsNullOrWhiteSpace(FirebaseUid);

    public string? FirebaseUid =>
        Principal?.FindFirstValue("user_id")
        ?? Principal?.FindFirstValue(ClaimTypes.NameIdentifier)
        ?? Principal?.FindFirstValue("sub");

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

    public async Task<AppUser?> GetCurrentUserAsync(CancellationToken ct = default)
    {
        if (!IsAuthenticated || string.IsNullOrWhiteSpace(FirebaseUid))
            return null;

        return await _db.Users.FirstOrDefaultAsync(u => u.FirebaseUid == FirebaseUid, ct);
    }

    public async Task<AppUser> GetOrCreateCurrentUserAsync(CancellationToken ct = default)
    {
        if (!IsAuthenticated || string.IsNullOrWhiteSpace(FirebaseUid))
            throw new UnauthorizedAccessException("Authenticated Firebase user is required.");

        var uid = FirebaseUid!;
        var email = Email ?? $"{uid}@firebase.local";
        var bootstrapSuperAdmins = (_config.GetSection("Auth:BootstrapSuperAdminEmails").Get<string[]>() ?? Array.Empty<string>())
            .Select(e => e.Trim().ToLowerInvariant())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var isBootstrapSuperAdmin = bootstrapSuperAdmins.Contains(email);

        var user = await _db.Users.FirstOrDefaultAsync(u => u.FirebaseUid == uid, ct)
            ?? await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user == null)
        {
            user = new AppUser
            {
                FirebaseUid = uid,
                Email = email,
                DisplayName = DisplayName ?? email.Split('@')[0],
                PhotoUrl = PhotoUrl,
                AuthProvider = "google.com",
                Status = "active",
                IsSuperAdmin = isBootstrapSuperAdmin,
                IsAdmin = isBootstrapSuperAdmin,
                LastLoginAt = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            _db.Users.Add(user);
        }
        else
        {
            if (string.IsNullOrWhiteSpace(user.FirebaseUid) || user.FirebaseUid != uid)
                user.FirebaseUid = uid;
            if (!string.IsNullOrWhiteSpace(Email) && !string.Equals(user.Email, email, StringComparison.OrdinalIgnoreCase))
                user.Email = email;
            if (!string.IsNullOrWhiteSpace(DisplayName) && string.IsNullOrWhiteSpace(user.DisplayName))
                user.DisplayName = DisplayName;
            if (!string.IsNullOrWhiteSpace(PhotoUrl))
                user.PhotoUrl = PhotoUrl;
            if (isBootstrapSuperAdmin)
            {
                user.IsSuperAdmin = true;
                user.IsAdmin = true;
            }
            user.LastLoginAt = DateTime.UtcNow;
            user.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return user;
    }
}
