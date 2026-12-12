using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Dysi.Api.Data;
using Dysi.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace Dysi.Api.Services;

public record AuthTokenResult(
    string AccessToken,
    DateTime ExpiresAt,
    string RefreshToken);

public interface IJwtTokenService
{
    Task<AuthTokenResult> IssueTokensAsync(AppUser user, CancellationToken ct = default);
    Task<(AuthTokenResult Tokens, AppUser User)?> RefreshAsync(string rawRefreshToken, CancellationToken ct = default);
    Task RevokeAsync(string rawRefreshToken, CancellationToken ct = default);
}

public class JwtTokenService : IJwtTokenService
{
    private const int AccessTokenMinutes = 60;
    private const int RefreshTokenDays = 14;

    private readonly IConfiguration _config;
    private readonly AppDbContext _db;

    public JwtTokenService(IConfiguration config, AppDbContext db)
    {
        _config = config;
        _db = db;
    }

    public async Task<AuthTokenResult> IssueTokensAsync(AppUser user, CancellationToken ct = default)
    {
        var (accessToken, expiresAt) = CreateAccessToken(user);
        var rawRefreshToken = GenerateSecureToken();
        var tokenHash = HashToken(rawRefreshToken);

        _db.UserRefreshTokens.Add(new UserRefreshToken
        {
            UserId = user.Id,
            TokenHash = tokenHash,
            ExpiresAt = DateTime.UtcNow.AddDays(RefreshTokenDays),
            CreatedAt = DateTime.UtcNow
        });

        await _db.SaveChangesAsync(ct);
        return new AuthTokenResult(accessToken, expiresAt, rawRefreshToken);
    }

    public async Task<(AuthTokenResult Tokens, AppUser User)?> RefreshAsync(string rawRefreshToken, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return null;

        var hash = HashToken(rawRefreshToken.Trim());
        var stored = await _db.UserRefreshTokens
            .Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

        if (stored?.User == null || stored.RevokedAt != null || stored.ExpiresAt <= DateTime.UtcNow)
            return null;

        if (stored.User.IsRestricted)
            return null;

        // Rotate refresh token
        stored.RevokedAt = DateTime.UtcNow;
        var nextTokens = await IssueTokensAsync(stored.User, ct);
        return (nextTokens, stored.User);
    }

    public async Task RevokeAsync(string rawRefreshToken, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(rawRefreshToken))
            return;

        var hash = HashToken(rawRefreshToken.Trim());
        var stored = await _db.UserRefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (stored != null && stored.RevokedAt == null)
        {
            stored.RevokedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
    }

    private (string Token, DateTime ExpiresAt) CreateAccessToken(AppUser user)
    {
        var issuer = _config["Jwt:Issuer"] ?? "dysi-api";
        var audience = _config["Jwt:Audience"] ?? "dysi-web";
        var signingKey = ResolveSigningKey(_config);

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new("dysi_uid", user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(JwtRegisteredClaimNames.Name, user.DisplayName),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N"))
        };

        if (!string.IsNullOrWhiteSpace(user.GoogleSubjectId))
            claims.Add(new Claim("google_sub", user.GoogleSubjectId));
        if (!string.IsNullOrWhiteSpace(user.FirebaseUid))
            claims.Add(new Claim("firebase_uid", user.FirebaseUid));
        if (!string.IsNullOrWhiteSpace(user.PhotoUrl))
            claims.Add(new Claim("picture", user.PhotoUrl));
        if (user.IsSuperAdmin && !user.IsRestricted)
            claims.Add(new Claim(ClaimTypes.Role, "SuperAdmin"));
        if ((user.IsAdmin || user.IsSuperAdmin) && !user.IsRestricted)
            claims.Add(new Claim(ClaimTypes.Role, "Admin"));

        var expiresAt = DateTime.UtcNow.AddMinutes(AccessTokenMinutes);
        var creds = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var jwt = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt,
            signingCredentials: creds);

        return (new JwtSecurityTokenHandler().WriteToken(jwt), expiresAt);
    }

    public static SymmetricSecurityKey ResolveSigningKey(IConfiguration config)
    {
        var secret = config["Jwt:SigningKey"];
        if (string.IsNullOrWhiteSpace(secret) || secret.Length < 32)
            throw new InvalidOperationException("Jwt:SigningKey must be configured with at least 32 characters (User Secrets locally, Azure App Settings in production).");

        return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
    }

    private static string GenerateSecureToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(bytes).Replace('+', '-').Replace('/', '_').TrimEnd('=');
    }

    private static string HashToken(string rawToken)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(rawToken));
        return Convert.ToHexString(hash);
    }
}
