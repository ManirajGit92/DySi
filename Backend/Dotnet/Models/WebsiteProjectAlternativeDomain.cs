
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class WebsiteProjectAlternativeDomain
{
    public int Id { get; set; }

    public int ProjectRequestId { get; set; }

    [Required, MaxLength(255)]
    public string DomainName { get; set; } = string.Empty;

    [JsonIgnore]
    public WebsiteProjectRequest? ProjectRequest { get; set; }
}
