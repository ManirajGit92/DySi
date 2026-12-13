using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using Dysi.Api.Data;
using Dysi.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace Dysi.Api.Services;

public record GoogleVerifiedUser(
    string SubjectId,
    string Email,
    bool EmailVerified,
    string DisplayName,
    string? PhotoUrl);

public interface IGoogleOAuthService
{
    string GetClientId();
    Task<GoogleVerifiedUser> ExchangeCodeAndValidateAsync(
        string code,
        string codeVerifier,
        string redirectUri,
        string? expectedNonce,
        CancellationToken ct = default);
    Task<AppUser> ProvisionOrLinkUserAsync(GoogleVerifiedUser googleUser, CancellationToken ct = default);
}

public class GoogleOAuthService : IGoogleOAuthService
{
    private const string GoogleTokenEndpoint = "https://oauth2.googleapis.com/token";
    private const string GoogleOidcMetadataAddress = "https://accounts.google.com/.well-known/openid-configuration";

    private static readonly ConfigurationManager<OpenIdConnectConfiguration> OidcConfigManager =
        new(GoogleOidcMetadataAddress, new OpenIdConnectConfigurationRetriever(), new HttpDocumentRetriever());

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly AppDbContext _db;
    private readonly ILogger<GoogleOAuthService> _logger;

    public GoogleOAuthService(
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        AppDbContext db,
        ILogger<GoogleOAuthService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
        _db = db;
        _logger = logger;
    }

    public string GetClientId()
    {
        var clientId = _config["Authentication:Google:ClientId"];
        if (string.IsNullOrWhiteSpace(clientId))
            throw new InvalidOperationException("Authentication:Google:ClientId is not configured.");
        return clientId.Trim();
    }

    public async Task<GoogleVerifiedUser> ExchangeCodeAndValidateAsync(
        string code,
        string codeVerifier,
        string redirectUri,
        string? expectedNonce,
        CancellationToken ct = default)
    {
        var clientId = GetClientId();
        var clientSecret = _config["Authentication:Google:ClientSecret"];
        if (string.IsNullOrWhiteSpace(clientSecret))
            throw new InvalidOperationException("Authentication:Google:ClientSecret is not configured.");

        var allowedRedirects = _config.GetSection("Authentication:Google:AllowedRedirectUris").Get<string[]>()
            ?? new[]
            {
                "http://localhost:4200/auth/google/callback",
                "https://dysi.web.app/auth/google/callback",
                "https://www.dysi.web.app/auth/google/callback"
            };

        if (!allowedRedirects.Contains(redirectUri, StringComparer.OrdinalIgnoreCase))
            throw new SecurityTokenValidationException("Redirect URI is not in the allowed list.");

        var client = _httpClientFactory.CreateClient("GoogleOAuth");
        using var form = new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["code"] = code,
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret.Trim(),
            ["redirect_uri"] = redirectUri,
            ["grant_type"] = "authorization_code",
            ["code_verifier"] = codeVerifier
        });

        using var tokenResponse = await client.PostAsync(GoogleTokenEndpoint, form, ct);
        var body = await tokenResponse.Content.ReadAsStringAsync(ct);

        if (!tokenResponse.IsSuccessStatusCode)
        {
            _logger.LogWarning("Google token exchange failed with status {StatusCode}.", (int)tokenResponse.StatusCode);
            throw new SecurityTokenValidationException("Google authorization code exchange failed.");
        }

        var tokenPayload = JsonSerializer.Deserialize<GoogleTokenResponse>(body);
        if (string.IsNullOrWhiteSpace(tokenPayload?.IdToken))
            throw new SecurityTokenValidationException("Google did not return an ID token.");

        return await ValidateGoogleIdTokenAsync(tokenPayload.IdToken, clientId, expectedNonce, ct);
    }

    private async Task<GoogleVerifiedUser> ValidateGoogleIdTokenAsync(
        string idToken,
        string expectedClientId,
        string? expectedNonce,
        CancellationToken ct)
    {
        var oidcConfig = await OidcConfigManager.GetConfigurationAsync(ct);

        var validationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuers = new[] { "https://accounts.google.com", "accounts.google.com" },
            ValidateAudience = true,
            ValidAudience = expectedClientId,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKeys = oidcConfig.SigningKeys,
            ClockSkew = TimeSpan.FromMinutes(2)
        };

        var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
        var principal = handler.ValidateToken(idToken, validationParameters, out _);

        if (!string.IsNullOrWhiteSpace(expectedNonce))
        {
            var tokenNonce = principal.FindFirstValue("nonce");
            if (!string.Equals(tokenNonce, expectedNonce, StringComparison.Ordinal))
                throw new SecurityTokenValidationException("Google ID token nonce mismatch.");
        }

        var sub = principal.FindFirstValue("sub");
        var email = principal.FindFirstValue("email")?.Trim().ToLowerInvariant();
        var emailVerifiedRaw = principal.FindFirstValue("email_verified");
        var emailVerified = string.Equals(emailVerifiedRaw, "true", StringComparison.OrdinalIgnoreCase);
        var name = principal.FindFirstValue("name") ?? email?.Split('@')[0] ?? "DySi User";
        var picture = principal.FindFirstValue("picture");

        if (string.IsNullOrWhiteSpace(sub) || string.IsNullOrWhiteSpace(email))
            throw new SecurityTokenValidationException("Google ID token is missing required subject or email claims.");

        return new GoogleVerifiedUser(sub, email, emailVerified, name, picture);
    }

    public async Task<AppUser> ProvisionOrLinkUserAsync(GoogleVerifiedUser googleUser, CancellationToken ct = default)
    {
        var bootstrapSuperAdmins = (_config.GetSection("Auth:BootstrapSuperAdminEmails").Get<string[]>() ?? Array.Empty<string>())
            .Select(e => e.Trim().ToLowerInvariant())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var isBootstrapSuperAdmin = googleUser.EmailVerified && bootstrapSuperAdmins.Contains(googleUser.Email);

        // 1. Primary lookup by stable Google subject ID ("sub")
        var user = await _db.Users.FirstOrDefaultAsync(u => u.GoogleSubjectId == googleUser.SubjectId, ct);

        // 2. Safe account-linking for legacy Firebase users ONLY when Google email is verified
        if (user == null && googleUser.EmailVerified)
        {
            user = await _db.Users.FirstOrDefaultAsync(u => u.Email == googleUser.Email, ct);
            if (user != null)
            {
                if (!string.IsNullOrWhiteSpace(user.GoogleSubjectId) &&
                    !string.Equals(user.GoogleSubjectId, googleUser.SubjectId, StringComparison.Ordinal))
                {
                    throw new InvalidOperationException("Account email is already linked to a different Google identity.");
                }
                user.GoogleSubjectId = googleUser.SubjectId;
            }
        }

        if (user == null)
        {
            user = new AppUser
            {
                GoogleSubjectId = googleUser.SubjectId,
                Email = googleUser.Email,
                EmailVerified = googleUser.EmailVerified,
                DisplayName = googleUser.DisplayName,
                PhotoUrl = googleUser.PhotoUrl,
                AuthProvider = "google",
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
            // Handle Google email changes safely without violating uniqueness
            if (googleUser.EmailVerified && !string.Equals(user.Email, googleUser.Email, StringComparison.OrdinalIgnoreCase))
            {
                var emailTaken = await _db.Users.AnyAsync(u => u.Email == googleUser.Email && u.Id != user.Id, ct);
                if (!emailTaken)
                    user.Email = googleUser.Email;
            }

            user.EmailVerified = user.EmailVerified || googleUser.EmailVerified;
            if (string.IsNullOrWhiteSpace(user.DisplayName))
                user.DisplayName = googleUser.DisplayName;
            if (!string.IsNullOrWhiteSpace(googleUser.PhotoUrl))
                user.PhotoUrl = googleUser.PhotoUrl;
            if (isBootstrapSuperAdmin)
            {
                user.IsSuperAdmin = true;
                user.IsAdmin = true;
            }
            user.AuthProvider = "google";
            user.LastLoginAt = DateTime.UtcNow;
            user.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return user;
    }

    private sealed class GoogleTokenResponse
    {
        [JsonPropertyName("id_token")]
        public string? IdToken { get; set; }
    }
}
