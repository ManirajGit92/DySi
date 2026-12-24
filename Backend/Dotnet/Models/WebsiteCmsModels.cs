using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Dysi.Api.Models;

public class WebsiteMenu
{
    public int Id { get; set; }

    public int? WebsiteId { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    [Required, MaxLength(150)]
    public string Title { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string RouteKey { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string SectionKey { get; set; } = string.Empty;

    public int SortOrder { get; set; }

    public bool IsVisible { get; set; } = true;

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public Website? Website { get; set; }
}

public class WebsiteSection
{
    public int Id { get; set; }

    public int? WebsiteId { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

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

    [MaxLength(128)]
    public string? FirebaseDocId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public Website? Website { get; set; }
}

public class WebsiteSetting
{
    public int Id { get; set; }

    public int? WebsiteId { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    /// <summary>"global" for official DySi site or the tenant's FirebaseUid.</summary>
    [Required, MaxLength(128)]
    public string ScopeKey { get; set; } = "global";

    public string? ThemeSettingsJson { get; set; }

    public string? HeaderSettingsJson { get; set; }

    public string? FooterSettingsJson { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [JsonIgnore]
    public Website? Website { get; set; }
}

public class ContentHistorySnapshot
{
    public int Id { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    [Required, MaxLength(128)]
    public string ScopeKey { get; set; } = "global";

    [Required, MaxLength(250)]
    public string Label { get; set; } = string.Empty;

    [MaxLength(100)]
    public string SourceType { get; set; } = "backup";

    [MaxLength(150)]
    public string? TemplateName { get; set; }

    public string SectionsJson { get; set; } = "[]";

    public string MenusJson { get; set; } = "[]";

    public string? ThemeSettingsJson { get; set; }

    public string? HeaderSettingsJson { get; set; }

    public string? FooterSettingsJson { get; set; }

    public string? AgentConfigJson { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class WebsiteCustomPage
{
    public int Id { get; set; }

    public int? WebsiteId { get; set; }

    public int? OwnerUserId { get; set; }

    [MaxLength(128)]
    public string? OwnerFirebaseUid { get; set; }

    /// <summary>"global" for official DySi site or "website:{websiteId}" for a customer domain.</summary>
    [Required, MaxLength(128)]
    public string ScopeKey { get; set; } = "global";

    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string RouteSlug { get; set; } = string.Empty;

    public string HtmlContent { get; set; } = string.Empty;

    public string CssContent { get; set; } = string.Empty;

    public string JsContent { get; set; } = string.Empty;

    public bool IsPublished { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    [JsonIgnore]
    public Website? Website { get; set; }
}
