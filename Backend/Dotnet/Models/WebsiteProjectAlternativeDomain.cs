
using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.Models;

public class WebsiteProjectAlternativeDomain
{
    public int Id { get; set; }

    public int ProjectRequestId { get; set; }

    [Required, MaxLength(255)]
    public string DomainName { get; set; } = string.Empty;

    public WebsiteProjectRequest? ProjectRequest { get; set; }
}
