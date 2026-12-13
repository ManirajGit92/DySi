using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class AppUser
{
    public int Id { get; set; }

    /// <summary>Stable Google OIDC subject identifier ("sub" claim).</summary>
    [MaxLength(128)]
    public string? GoogleSubjectId { get; set; }

    /// <summary>Legacy Firebase UID retained only for preserving ownership of migrated records.</summary>
    [MaxLength(128)]
    public string? FirebaseUid { get; set; }

    [Required, MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    public bool EmailVerified { get; set; }

    [MaxLength(150)]
    public string DisplayName { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? Phone { get; set; }

    [MaxLength(500)]
    public string? PhotoUrl { get; set; }

    public string? ContactAddress { get; set; }

    [MaxLength(50)]
    public string AuthProvider { get; set; } = "google";

    [MaxLength(30)]
    public string Status { get; set; } = "active";

    public bool IsAdmin { get; set; }

    public bool IsSuperAdmin { get; set; }

    public bool IsRestricted { get; set; }

    /// <summary>JSON dictionary of admin section permissions (dashboard, products, settings, etc.).</summary>
    public string? SectionPermissionsJson { get; set; }

    /// <summary>JSON blob preserving extended profile form fields.</summary>
    public string? ProfileDataJson { get; set; }

    public DateTime? LastLoginAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public UserPreference? Preference { get; set; }

    [JsonIgnore]
    public ICollection<UserRefreshToken> RefreshTokens { get; set; } = new List<UserRefreshToken>();
}

public class UserRefreshToken
{
    public int Id { get; set; }

    public int UserId { get; set; }

    [Required, MaxLength(128)]
    public string TokenHash { get; set; } = string.Empty;

    public DateTime ExpiresAt { get; set; }

    public DateTime? RevokedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public AppUser? User { get; set; }
}

public class AccessControlLog
{
    public int Id { get; set; }

    [Required, MaxLength(200)]
    public string TargetEmail { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Action { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string PerformedBy { get; set; } = string.Empty;

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class UserPreference
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string? DefaultBookingInfoJson { get; set; }

    public string? ColumnPreferencesJson { get; set; }

    public string? AdminColumnPreferencesJson { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public AppUser? User { get; set; }
}
