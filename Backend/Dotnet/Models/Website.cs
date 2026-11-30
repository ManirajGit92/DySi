namespace DynamicWebsite.Api.Models;
// test git
public class Website
{
    public int Id { get; set; }

    public string BusinessName { get; set; } = "";

    public string BusinessType { get; set; } = "";

    public string TemplateName { get; set; } = "";

    public string PrimaryColor { get; set; } = "#007bff";

    public string DomainName { get; set; } = "";

    public bool IsPublished { get; set; }

    public DateTime CreatedAt { get; set; }
        = DateTime.UtcNow;
} 