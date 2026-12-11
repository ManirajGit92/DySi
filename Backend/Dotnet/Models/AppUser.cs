using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class AppUser
{
    public int Id { get; set; }

    [Required, MaxLength(128)]
    public string FirebaseUid { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(150)]
    public string DisplayName { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? Phone { get; set; }

    [MaxLength(500)]
    public string? PhotoUrl { get; set; }

    public string? ContactAddress { get; set; }

    [MaxLength(50)]
    public string AuthProvider { get; set; } = "google.com";

    [MaxLength(30)]
    public string Status { get; set; } = "active";

    public bool IsAdmin { get; set; }

    public bool IsSuperAdmin { get; set; }

    public bool IsRestricted { get; set; }

    /// <summary>JSON dictionary of admin section permissions (dashboard, products, settings, etc.).</summary>
    public string? SectionPermissionsJson { get; set; }

    /// <summary>JSON blob preserving extended profile form fields from Firestore user_profiles.</summary>
    public string? ProfileDataJson { get; set; }

    public DateTime? LastLoginAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public UserPreference? Preference { get; set; }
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
