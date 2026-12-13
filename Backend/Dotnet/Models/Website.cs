using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class Website
{
    public int Id { get; set; }

    public int? OwnerUserId { get; set; }

    public int? ProjectRequestId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    /// <summary>Unique lowercase URL slug for shared DySi hosting (e.g., "mani" for /mani). Stored separately from DomainName.</summary>
    [MaxLength(100)]
    public string? WebsiteSlug { get; set; }

    public string BusinessName { get; set; } = "";

    public string BusinessType { get; set; } = "";

    public string TemplateName { get; set; } = "";

    public string PrimaryColor { get; set; } = "#007bff";

    public string DomainName { get; set; } = "";

    [MaxLength(30)]
    public string SiteType { get; set; } = "subdomain";

    [MaxLength(100)]
    public string? Subdomain { get; set; }

    [MaxLength(100)]
    public string? NormalizedSubdomain { get; set; }

    [MaxLength(255)]
    public string? NormalizedDomain { get; set; }

    [MaxLength(30)]
    public string Status { get; set; } = "active";

    [MaxLength(30)]
    public string DomainStatus { get; set; } = "ACTIVE";

    public bool IsPublished { get; set; }

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public AppUser? OwnerUser { get; set; }

    [JsonIgnore]
    public WebsiteProjectRequest? ProjectRequest { get; set; }
}