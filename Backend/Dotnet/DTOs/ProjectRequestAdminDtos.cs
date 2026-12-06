using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class UpdateProjectStatusDto
{
    [Required, MaxLength(50)]
    public string Status { get; set; } = "New";
}

public class AssignProjectDto
{
    [MaxLength(150)]
    public string? AssignedTo { get; set; }
}

public class AddProjectCommentDto
{
    [Required, MaxLength(150)]
    public string AuthorName { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? AuthorEmail { get; set; }

    [Required]
    public string CommentText { get; set; } = string.Empty;
}
