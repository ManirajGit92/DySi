using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class FeedbackQuestion
{
    public int Id { get; set; }

    [Required, MaxLength(128)]
    public string QuestionKey { get; set; } = string.Empty;

    [Required, MaxLength(500)]
    public string QuestionText { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string Type { get; set; } = "text";

    public int SortOrder { get; set; }

    public string OptionsJson { get; set; } = "[]";

    public bool AllowCustomText { get; set; }

    public bool Required { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }
}

public class FeedbackResponse
{
    public int Id { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    [MaxLength(200)]
    public string? UserEmail { get; set; }

    public string AnswersJson { get; set; } = "{}";

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
}

public class AgentConfig
{
    public int Id { get; set; }

    [Required, MaxLength(50)]
    public string ConfigKey { get; set; } = "global";

    public string ConfigJson { get; set; } = "{}";

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class GymMemberWorkspace
{
    public int Id { get; set; }

    public int OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    public string WorkspaceJson { get; set; } = "{}";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }
}

public class MediaFile
{
    public int Id { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    [Required, MaxLength(260)]
    public string FileName { get; set; } = string.Empty;

    [Required, MaxLength(260)]
    public string StoredFileName { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string ContentType { get; set; } = "application/octet-stream";

    public long SizeBytes { get; set; }

    [Required, MaxLength(1000)]
    public string Url { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
