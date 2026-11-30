using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class WebsiteProjectComment
{
    public int Id { get; set; }

    public int ProjectRequestId { get; set; }

    [Required, MaxLength(150)]
    public string AuthorName { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? AuthorEmail { get; set; }

    [Required]
    public string CommentText { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public WebsiteProjectRequest? ProjectRequest { get; set; }
}
