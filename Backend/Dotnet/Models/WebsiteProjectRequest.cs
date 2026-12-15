
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class WebsiteProjectRequest
{
    public int Id { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    [MaxLength(200)]
    public string? Title { get; set; }

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(200)]
    public string EmailAddress { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string PhoneNumber { get; set; } = string.Empty;

    public string? ContactAddress { get; set; }

    [Required, MaxLength(100)]
    public string BusinessType { get; set; } = string.Empty;

    [MaxLength(255)]
    public string? PrimaryDomain { get; set; }

    public DateTime? ExpectedCompletionDate { get; set; }

    public decimal? ProjectBudget { get; set; }

    public string ProjectDescription { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string Status { get; set; } = "New";

    [MaxLength(150)]
    public string? AssignedTo { get; set; }

    [MaxLength(100)]
    public string? SelectedTemplateId { get; set; }

    [MaxLength(100)]
    public string? SelectedPlan { get; set; }

    [NotMapped]
    public string? WebsiteSlug { get; set; }

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }

    public ICollection<WebsiteProjectAlternativeDomain>
        AlternativeDomains { get; set; }
        = new List<WebsiteProjectAlternativeDomain>();

    public ICollection<WebsiteProjectComment>
        Comments { get; set; }
        = new List<WebsiteProjectComment>();
}
