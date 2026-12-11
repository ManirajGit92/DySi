using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class UpsertFeedbackQuestionDto
{
    [MaxLength(128)]
    public string? QuestionKey { get; set; }

    [Required, MaxLength(500)]
    public string QuestionText { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string Type { get; set; } = "text";

    public int SortOrder { get; set; }

    public string OptionsJson { get; set; } = "[]";

    public bool AllowCustomText { get; set; }

    public bool Required { get; set; }
}

public class SubmitFeedbackResponseDto
{
    [Required]
    public string AnswersJson { get; set; } = "{}";
}

public class UpsertAgentConfigDto
{
    [Required]
    public string ConfigJson { get; set; } = "{}";
}

public class UpsertGymWorkspaceDto
{
    [Required]
    public string WorkspaceJson { get; set; } = "{}";
}
