
using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class CreateWebsiteProjectRequestDto
{
    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress]
    public string EmailAddress { get; set; } = string.Empty;

    [Required]
    public string PhoneNumber { get; set; } = string.Empty;

    public string? ContactAddress { get; set; }

    [Required]
    public string BusinessType { get; set; } = string.Empty;

    public string? PrimaryDomain { get; set; }

    public DateTime? ExpectedCompletionDate { get; set; }

    public decimal? ProjectBudget { get; set; }

    [Required]
    public string ProjectDescription { get; set; } = string.Empty;

    public List<string> AlternativeDomains { get; set; } = new();
}
