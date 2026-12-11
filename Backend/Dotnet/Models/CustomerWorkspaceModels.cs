using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class UserProject
{
    public int Id { get; set; }

    public int OwnerUserId { get; set; }

    [Required, MaxLength(128)]
    public string OwnerFirebaseUid { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(100)]
    public string BusinessType { get; set; } = string.Empty;

    [MaxLength(100)]
    public string TemplateName { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Status { get; set; } = "Draft";

    /// <summary>Full structured project workspace payload (milestones, tasks, notes, etc.).</summary>
    public string? ProjectDataJson { get; set; }

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }
}

public class SupportChat
{
    public int Id { get; set; }

    public int OwnerUserId { get; set; }

    [Required, MaxLength(128)]
    public string OwnerFirebaseUid { get; set; } = string.Empty;

    [Required, MaxLength(250)]
    public string Subject { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Status { get; set; } = "open";

    public string MessagesJson { get; set; } = "[]";

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }
}
