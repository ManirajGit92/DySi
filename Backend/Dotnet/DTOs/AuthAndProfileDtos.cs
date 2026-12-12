using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class GoogleAuthExchangeDto
{
    [Required]
    public string Code { get; set; } = string.Empty;

    [Required]
    public string CodeVerifier { get; set; } = string.Empty;

    [Required]
    public string RedirectUri { get; set; } = string.Empty;

    public string? Nonce { get; set; }
}

public class RefreshTokenRequestDto
{
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}

public class AuthSessionResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public string RefreshToken { get; set; } = string.Empty;
    public AuthUserResponseDto User { get; set; } = new();
}

public class AuthUserResponseDto
{
    public int Id { get; set; }
    public string? GoogleSubjectId { get; set; }
    public string? FirebaseUid { get; set; }
    public string Email { get; set; } = string.Empty;
    public bool EmailVerified { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? PhotoUrl { get; set; }
    public string? ContactAddress { get; set; }
    public string AuthProvider { get; set; } = "google.com";
    public string Status { get; set; } = "active";
    public bool IsAdmin { get; set; }
    public bool IsSuperAdmin { get; set; }
    public bool IsRestricted { get; set; }
    public string? SectionPermissionsJson { get; set; }
    public string? ProfileDataJson { get; set; }
    public DateTime? LastLoginAt { get; set; }
}

public class UpdateProfileDto
{
    [MaxLength(150)]
    public string? DisplayName { get; set; }

    [MaxLength(30)]
    public string? Phone { get; set; }

    [MaxLength(500)]
    public string? PhotoUrl { get; set; }

    public string? ContactAddress { get; set; }

    public string? ProfileDataJson { get; set; }
}

public class UpdateUserRoleDto
{
    [Required, EmailAddress, MaxLength(200)]
    public string Email { get; set; } = string.Empty;
}

public class UpdateSectionPermissionsDto
{
    [Required, EmailAddress, MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    [Required]
    public Dictionary<string, bool> Sections { get; set; } = new();
}

public class UpdateUserPreferencesDto
{
    public string? DefaultBookingInfoJson { get; set; }
    public string? ColumnPreferencesJson { get; set; }
    public string? AdminColumnPreferencesJson { get; set; }
}

public class UpsertUserProjectDto
{
    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(100)]
    public string BusinessType { get; set; } = string.Empty;

    [MaxLength(100)]
    public string TemplateName { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Status { get; set; } = "Draft";

    public string? ProjectDataJson { get; set; }
}

public class UpsertSupportChatDto
{
    [Required, MaxLength(250)]
    public string Subject { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Status { get; set; } = "open";

    [Required]
    public string MessagesJson { get; set; } = "[]";
}
