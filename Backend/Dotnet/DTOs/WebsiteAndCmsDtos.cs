using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class UpsertWebsiteDto
{
    public int? ProjectRequestId { get; set; }

    [Required, MaxLength(200)]
    public string BusinessName { get; set; } = string.Empty;

    [MaxLength(100)]
    public string BusinessType { get; set; } = string.Empty;

    [MaxLength(100)]
    public string TemplateName { get; set; } = string.Empty;

    [MaxLength(30)]
    public string PrimaryColor { get; set; } = "#007bff";

    [MaxLength(255)]
    public string DomainName { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? WebsiteSlug { get; set; }

    [MaxLength(30)]
    public string SiteType { get; set; } = "subdomain";

    [MaxLength(100)]
    public string? Subdomain { get; set; }

    [MaxLength(30)]
    public string Status { get; set; } = "In Progress";

    [MaxLength(30)]
    public string DomainStatus { get; set; } = "ACTIVE";

    public bool IsPublished { get; set; }
}

public class UpdateWebsitePublishDto
{
    public bool IsPublished { get; set; }
}

public class UpdateWebsiteSlugDto
{
    [Required, MaxLength(100)]
    public string WebsiteSlug { get; set; } = string.Empty;
}

public class PublicWebsiteSummaryDto
{
    public int WebsiteId { get; set; }
    public int? ProjectRequestId { get; set; }
    public string BusinessName { get; set; } = string.Empty;
    public string BusinessType { get; set; } = string.Empty;
    public string WebsiteSlug { get; set; } = string.Empty;
    public string PrimaryDomain { get; set; } = string.Empty;
    public string TemplateName { get; set; } = string.Empty;
    public string PrimaryColor { get; set; } = "#007bff";
    public string Status { get; set; } = string.Empty;
    public bool IsPublished { get; set; }
}

public class UpsertWebsiteMenuDto
{
    public int? WebsiteId { get; set; }

    [Required, MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string RouteKey { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string SectionKey { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public bool IsVisible { get; set; } = true;
}

public class UpsertWebsiteSectionDto
{
    public int? WebsiteId { get; set; }

    [Required, MaxLength(100)]
    public string SectionKey { get; set; } = string.Empty;

    [MaxLength(300)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(300)]
    public string Subtitle { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string ImageUrl { get; set; } = string.Empty;

    [MaxLength(150)]
    public string ButtonText { get; set; } = string.Empty;

    [MaxLength(500)]
    public string ButtonLink { get; set; } = string.Empty;

    [MaxLength(50)]
    public string BackgroundColor { get; set; } = string.Empty;

    [MaxLength(50)]
    public string TextColor { get; set; } = string.Empty;

    [MaxLength(100)]
    public string FontFamily { get; set; } = string.Empty;

    [MaxLength(30)]
    public string FontSize { get; set; } = string.Empty;

    [MaxLength(50)]
    public string LayoutType { get; set; } = "default";

    public bool IsDarkSection { get; set; }

    public bool IsVisible { get; set; } = true;

    public int SortOrder { get; set; }

    public int? BgTransparency { get; set; }

    public string? CardsJson { get; set; }
    public string? FaqsJson { get; set; }
    public string? GalleryJson { get; set; }
    public string? SlidesJson { get; set; }
}

public class UpsertWebsiteSettingsDto
{
    public int? WebsiteId { get; set; }
    public string? ThemeSettingsJson { get; set; }
    public string? HeaderSettingsJson { get; set; }
    public string? FooterSettingsJson { get; set; }
}

public class ApplyContentSnapshotDto
{
    public bool BackupCurrent { get; set; }

    [MaxLength(250)]
    public string? BackupLabel { get; set; }

    [MaxLength(150)]
    public string? TemplateName { get; set; }

    public List<UpsertWebsiteMenuDto> Menus { get; set; } = new();

    public List<UpsertWebsiteSectionDto> Sections { get; set; } = new();

    public string? ThemeSettingsJson { get; set; }

    public string? HeaderSettingsJson { get; set; }

    public string? FooterSettingsJson { get; set; }

    public string? AgentConfigJson { get; set; }
}

public class RestoreHistorySnapshotDto
{
    public bool BackupCurrent { get; set; }

    [MaxLength(250)]
    public string? BackupLabel { get; set; }
}

public class UpsertWebsiteCustomPageDto
{
    public int? WebsiteId { get; set; }

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string RouteSlug { get; set; } = string.Empty;

    public string HtmlContent { get; set; } = string.Empty;

    public string CssContent { get; set; } = string.Empty;

    public string JsContent { get; set; } = string.Empty;

    public bool IsPublished { get; set; } = true;
}
