
using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class CreateWebsiteProjectRequestDto
{
    [Required, MaxLength(200)]
    public string ProjectName { get; set; } = string.Empty;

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

    [MaxLength(50)]
    public string? Status { get; set; }

    [MaxLength(100)]
    public string? SelectedTemplateId { get; set; }

    [MaxLength(150)]
    public string? TemplateName { get; set; }

    [MaxLength(100)]
    public string? SelectedPlan { get; set; }
}

public class UpdateWebsiteProjectRequestDto
{
    [MaxLength(200)]
    public string? ProjectName { get; set; }

    public string? FullName { get; set; }

    [EmailAddress]
    public string? EmailAddress { get; set; }

    public string? PhoneNumber { get; set; }

    public string? ContactAddress { get; set; }

    [Required]
    public string BusinessType { get; set; } = string.Empty;

    public string? PrimaryDomain { get; set; }

    public DateTime? ExpectedCompletionDate { get; set; }

    public decimal? ProjectBudget { get; set; }

    [Required]
    public string ProjectDescription { get; set; } = string.Empty;

    public List<string> AlternativeDomains { get; set; } = new();

    [MaxLength(50)]
    public string? Status { get; set; }

    [MaxLength(100)]
    public string? SelectedTemplateId { get; set; }

    [MaxLength(150)]
    public string? TemplateName { get; set; }

    [MaxLength(100)]
    public string? SelectedPlan { get; set; }
}
