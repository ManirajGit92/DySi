using System.Security.Claims;
using Dysi.Api.Data;
using Dysi.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Services;

/// <summary>
/// Enriches validated Firebase JWT principals with SQL Server RBAC roles (Admin, SuperAdmin, Restricted).
/// </summary>
public class FirebaseRoleClaimsTransformation : IClaimsTransformation
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly ILogger<FirebaseRoleClaimsTransformation> _logger;

    public FirebaseRoleClaimsTransformation(
        AppDbContext db,
        IConfiguration config,
        ILogger<FirebaseRoleClaimsTransformation> logger)
    {
        _db = db;
        _config = config;
        _logger = logger;
    }

    public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
    {
        if (principal.Identity is not ClaimsIdentity identity || !identity.IsAuthenticated)
            return principal;

        if (identity.HasClaim(c => c.Type == "dysi:claims_loaded"))
            return principal;

        var uid = principal.FindFirstValue("user_id")
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? principal.FindFirstValue("sub");
        var email = (principal.FindFirstValue(ClaimTypes.Email)
            ?? principal.FindFirstValue("email"))?.Trim().ToLowerInvariant();

        if (string.IsNullOrWhiteSpace(uid) && string.IsNullOrWhiteSpace(email))
            return principal;

        var bootstrapSuperAdmins = (_config.GetSection("Auth:BootstrapSuperAdminEmails").Get<string[]>() ?? Array.Empty<string>())
            .Select(e => e.Trim().ToLowerInvariant())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        AppUser? user = null;
        try
        {
            user = await _db.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u =>
                    (!string.IsNullOrWhiteSpace(uid) && u.FirebaseUid == uid) ||
                    (!string.IsNullOrWhiteSpace(email) && u.Email == email));
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not query Users table during role transformation (ensure EF Core migrations are applied).");
        }

        var isRestricted = user?.IsRestricted == true;
        var isSuperAdmin = !isRestricted && (user?.IsSuperAdmin == true || (!string.IsNullOrWhiteSpace(email) && bootstrapSuperAdmins.Contains(email)));
        var isAdmin = !isRestricted && (isSuperAdmin || user?.IsAdmin == true);

        identity.AddClaim(new Claim("dysi:claims_loaded", "true"));
        identity.AddClaim(new Claim("dysi:restricted", isRestricted ? "true" : "false"));

        if (isSuperAdmin)
            identity.AddClaim(new Claim(ClaimTypes.Role, "SuperAdmin"));
        if (isAdmin)
            identity.AddClaim(new Claim(ClaimTypes.Role, "Admin"));

        return principal;
    }
}
