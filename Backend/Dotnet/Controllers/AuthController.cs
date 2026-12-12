using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IGoogleOAuthService _googleAuth;
    private readonly IJwtTokenService _jwtTokens;
    private readonly ICurrentUserService _currentUser;
    private readonly ILogger<AuthController> _logger;

    public AuthController(
        IGoogleOAuthService googleAuth,
        IJwtTokenService jwtTokens,
        ICurrentUserService currentUser,
        ILogger<AuthController> logger)
    {
        _googleAuth = googleAuth;
        _jwtTokens = jwtTokens;
        _currentUser = currentUser;
        _logger = logger;
    }

    // GET: api/auth/google/config (public non-secret Google OAuth Client ID for Angular PKCE flow)
    [HttpGet("google/config")]
    [AllowAnonymous]
    public IActionResult GetGoogleConfig()
    {
        try
        {
            return Ok(new { clientId = _googleAuth.GetClientId() });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogError(ex, "Google OAuth ClientId is not configured.");
            return StatusCode(500, new { message = "Google authentication is not configured on the server." });
        }
    }

    // POST: api/auth/google (exchanges PKCE authorization code with Google and issues DySi JWT session)
    [HttpPost("google")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthSessionResponseDto>> SignInWithGoogle(
        [FromBody] GoogleAuthExchangeDto dto,
        CancellationToken ct)
    {
        try
        {
            var googleUser = await _googleAuth.ExchangeCodeAndValidateAsync(
                dto.Code,
                dto.CodeVerifier,
                dto.RedirectUri,
                dto.Nonce,
                ct);

            var user = await _googleAuth.ProvisionOrLinkUserAsync(googleUser, ct);
            if (user.IsRestricted)
                return StatusCode(403, new { message = "Your account has been restricted. Please contact support." });

            var tokens = await _jwtTokens.IssueTokensAsync(user, ct);

            return Ok(new AuthSessionResponseDto
            {
                AccessToken = tokens.AccessToken,
                ExpiresAt = tokens.ExpiresAt,
                RefreshToken = tokens.RefreshToken,
                User = Map(user)
            });
        }
        catch (SecurityTokenValidationException ex)
        {
            _logger.LogWarning(ex, "Google OAuth validation failed.");
            return Unauthorized(new { message = "Google authentication failed. Please try again." });
        }
        catch (InvalidOperationException ex)
        {
            _logger.LogWarning(ex, "Google OAuth account provisioning failed.");
            return BadRequest(new { message = ex.Message });
        }
    }

    // GET: api/auth/me
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<AuthUserResponseDto>> Me(CancellationToken ct)
    {
        var user = await _currentUser.GetCurrentUserAsync(ct);
        if (user == null)
            return Unauthorized(new { message = "User session not found." });

        return Ok(Map(user));
    }

    // POST: api/auth/refresh
    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthSessionResponseDto>> Refresh(
        [FromBody] RefreshTokenRequestDto dto,
        CancellationToken ct)
    {
        var result = await _jwtTokens.RefreshAsync(dto.RefreshToken, ct);
        if (result == null)
            return Unauthorized(new { message = "Session expired. Please sign in again." });

        return Ok(new AuthSessionResponseDto
        {
            AccessToken = result.Value.Tokens.AccessToken,
            ExpiresAt = result.Value.Tokens.ExpiresAt,
            RefreshToken = result.Value.Tokens.RefreshToken,
            User = Map(result.Value.User)
        });
    }

    // POST: api/auth/logout
    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout([FromBody] RefreshTokenRequestDto? dto, CancellationToken ct)
    {
        if (!string.IsNullOrWhiteSpace(dto?.RefreshToken))
            await _jwtTokens.RevokeAsync(dto.RefreshToken, ct);

        return Ok(new { success = true });
    }

    private static AuthUserResponseDto Map(AppUser u) => new()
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
        ProfileDataJson = u.ProfileDataJson,
        LastLoginAt = u.LastLoginAt
    };
}
