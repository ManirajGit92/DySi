using System.Security.Claims;
using Dysi.Api.Data;
using Dysi.Api.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Services;

/// <summary>
/// Enriches validated DySi JWT principals with live SQL Server RBAC roles (Admin, SuperAdmin, Restricted)
/// so role revocations or account restrictions take effect immediately.
/// </summary>
public class SqlRoleClaimsTransformation : IClaimsTransformation
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly ILogger<SqlRoleClaimsTransformation> _logger;

    public SqlRoleClaimsTransformation(
        AppDbContext db,
        IConfiguration config,
        ILogger<SqlRoleClaimsTransformation> logger)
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

        var rawId = principal.FindFirstValue("dysi_uid")
            ?? principal.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? principal.FindFirstValue("sub");
        int.TryParse(rawId, out var userId);

        var email = (principal.FindFirstValue(ClaimTypes.Email)
            ?? principal.FindFirstValue("email"))?.Trim().ToLowerInvariant();

        var bootstrapSuperAdmins = (_config.GetSection("Auth:BootstrapSuperAdminEmails").Get<string[]>() ?? Array.Empty<string>())
            .Select(e => e.Trim().ToLowerInvariant())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        AppUser? user = null;
        try
        {
            if (userId > 0)
                user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
            else if (!string.IsNullOrWhiteSpace(email))
                user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not query Users table during role transformation.");
        }

        // Remove stale JWT role claims and apply live DB role state
        foreach (var existingRole in identity.FindAll(ClaimTypes.Role).ToList())
            identity.RemoveClaim(existingRole);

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
