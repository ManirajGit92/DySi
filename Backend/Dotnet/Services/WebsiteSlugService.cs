using System.Text.RegularExpressions;
using Dysi.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Services;

public interface IWebsiteSlugService
{
    bool IsReserved(string slug);
    string NormalizeSlug(string? raw);
    string DeriveSlugFromDomainOrName(string? domain, string? fallbackName);
    bool IsValidSlug(string slug);
    bool IsStatusPubliclyPermitted(string? status);
    Task<string> EnsureUniqueSlugAsync(string baseSlug, int? excludeWebsiteId = null, CancellationToken ct = default);
}

public partial class WebsiteSlugService : IWebsiteSlugService
{
    private static readonly HashSet<string> ReservedSlugs = new(StringComparer.OrdinalIgnoreCase)
    {
        "official",
        "admin",
        "super-admin",
        "auth",
        "api",
        "assets",
        "services",
        "bookticket",
        "add-feedback",
        "profile",
        "gym",
        "test",
        "login",
        "register",
        "forgot-password",
        "change-password",
        "settings",
        "public",
        "home",
        "about",
        "contact",
        "products",
        "404",
        "not-found",
        "swagger",
        "uploads"
    };

    private static readonly HashSet<string> PermittedPublicStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "In Progress",
        "Completed"
    };

    private readonly AppDbContext _db;

    public WebsiteSlugService(AppDbContext db)
    {
        _db = db;
    }

    public bool IsReserved(string slug) => ReservedSlugs.Contains(slug);

    public bool IsStatusPubliclyPermitted(string? status)
        => !string.IsNullOrWhiteSpace(status) && PermittedPublicStatuses.Contains(status.Trim());

    public string NormalizeSlug(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
            return string.Empty;

        var value = raw.Trim().ToLowerInvariant();
        value = Regex.Replace(value, @"[^a-z0-9-]+", "-");
        value = Regex.Replace(value, @"-{2,}", "-").Trim('-');

        if (value.Length > 50)
            value = value[..50].TrimEnd('-');

        return value;
    }

    /// <summary>
    /// Derives an initial website slug from a domain (e.g., "www.mani.com" -> "mani",
    /// "https://www.examplebusiness.in" -> "examplebusiness") or falls back to business name.
    /// Does NOT overwrite the stored original domain.
    /// </summary>
    public string DeriveSlugFromDomainOrName(string? domain, string? fallbackName)
    {
        if (!string.IsNullOrWhiteSpace(domain))
        {
            var host = domain.Trim().ToLowerInvariant();
            host = Regex.Replace(host, @"^https?://", string.Empty);
            var slashIdx = host.IndexOf('/');
            if (slashIdx >= 0) host = host[..slashIdx];
            var colonIdx = host.IndexOf(':');
            if (colonIdx >= 0) host = host[..colonIdx];
            if (host.StartsWith("www.")) host = host[4..];

            // Strip TLD / multi-part TLD (e.g. .com, .co.in, .in)
            var dotIdx = host.IndexOf('.');
            var label = dotIdx > 0 ? host[..dotIdx] : host;

            var normalized = NormalizeSlug(label);
            if (!string.IsNullOrWhiteSpace(normalized) && !IsReserved(normalized))
                return normalized;
        }

        var fromName = NormalizeSlug(fallbackName);
        if (!string.IsNullOrWhiteSpace(fromName) && !IsReserved(fromName))
            return fromName;

        return "site";
    }

    public bool IsValidSlug(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug) || slug.Length < 2 || slug.Length > 50)
            return false;
        if (IsReserved(slug))
            return false;
        return SlugRegex().IsMatch(slug);
    }

    public async Task<string> EnsureUniqueSlugAsync(string baseSlug, int? excludeWebsiteId = null, CancellationToken ct = default)
    {
        var candidate = NormalizeSlug(baseSlug);
        if (string.IsNullOrWhiteSpace(candidate) || candidate.Length < 2 || IsReserved(candidate))
            candidate = "site";

        var suffix = 1;
        var current = candidate;
        while (await _db.Websites.AnyAsync(
            w => w.WebsiteSlug == current && (!excludeWebsiteId.HasValue || w.Id != excludeWebsiteId.Value), ct))
        {
            suffix++;
            var suffixText = $"-{suffix}";
            var maxBaseLen = Math.Max(1, 50 - suffixText.Length);
            var trimmed = candidate.Length > maxBaseLen ? candidate[..maxBaseLen].TrimEnd('-') : candidate;
            current = $"{trimmed}{suffixText}";
        }

        return current;
    }

    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex SlugRegex();
}
