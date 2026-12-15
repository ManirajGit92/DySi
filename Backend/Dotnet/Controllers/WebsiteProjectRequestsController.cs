using System.Text.Json;
using System.Text.RegularExpressions;
using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class WebsiteProjectRequestsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ICurrentUserService _currentUser;
    private readonly IWebsiteSlugService _slugService;

    public WebsiteProjectRequestsController(
        AppDbContext context,
        ICurrentUserService currentUser,
        IWebsiteSlugService slugService)
    {
        _context = context;
        _currentUser = currentUser;
        _slugService = slugService;
    }

    private static readonly Regex DomainRegex = new(
        @"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private static readonly HashSet<string> ReservedDomainStems = new(StringComparer.OrdinalIgnoreCase)
    {
        "official", "admin", "super-admin", "superadmin", "api", "auth", "assets", "404"
    };

    private static string NormalizeDomainHost(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return string.Empty;
        var host = raw.Trim().ToLowerInvariant();
        host = Regex.Replace(host, @"^https?://", string.Empty);
        host = host.Split('/')[0].Split('?')[0].Split('#')[0].Trim();
        if (host.StartsWith("www.")) host = host[4..];
        return host.Trim('.');
    }

    private static string ExtractDomainStem(string normalizedHost)
    {
        if (string.IsNullOrWhiteSpace(normalizedHost)) return string.Empty;
        return normalizedHost.Split('.')[0].Trim().ToLowerInvariant();
    }

    private async Task<(bool IsValid, bool IsReserved, bool IsAvailable, string? Message)> ValidatePrimaryDomainAsync(
        string? rawDomain,
        int? excludeProjectId,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(rawDomain))
        {
            return (true, false, true, null);
        }

        var normalized = NormalizeDomainHost(rawDomain);
        if (string.IsNullOrWhiteSpace(normalized) || !DomainRegex.IsMatch(normalized))
        {
            return (false, false, false, "Please enter a valid domain name (for example: www.mybusiness.com or mybusiness.in).");
        }

        var stem = ExtractDomainStem(normalized);
        if (ReservedDomainStems.Contains(stem) || stem.Equals("official", StringComparison.OrdinalIgnoreCase))
        {
            return (false, true, false, "The domain name 'official' is reserved for DySi and cannot be used.");
        }

        var existingDomains = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Where(x => x.PrimaryDomain != null && x.PrimaryDomain != "" && (!excludeProjectId.HasValue || x.Id != excludeProjectId.Value))
            .Select(x => x.PrimaryDomain!)
            .ToListAsync(ct);

        if (existingDomains.Any(d =>
            string.Equals(NormalizeDomainHost(d), normalized, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(ExtractDomainStem(NormalizeDomainHost(d)), stem, StringComparison.OrdinalIgnoreCase)))
        {
            return (true, false, false, "This domain name is already chosen by another project. Please enter a different domain.");
        }

        var existingWebsites = await _context.Websites
            .AsNoTracking()
            .Where(w => (!excludeProjectId.HasValue || w.ProjectRequestId != excludeProjectId.Value))
            .Select(w => new { w.DomainName, w.WebsiteSlug })
            .ToListAsync(ct);

        if (existingWebsites.Any(w =>
            (!string.IsNullOrWhiteSpace(w.DomainName) && string.Equals(NormalizeDomainHost(w.DomainName), normalized, StringComparison.OrdinalIgnoreCase)) ||
            (!string.IsNullOrWhiteSpace(w.WebsiteSlug) && string.Equals(w.WebsiteSlug.Trim(), stem, StringComparison.OrdinalIgnoreCase))))
        {
            return (true, false, false, "This domain name is already registered on DySi. Please enter a different domain.");
        }

        return (true, false, true, "Domain name is available.");
    }

    private async Task<(bool IsAvailable, string? Message)> ValidateProjectNameAsync(
        string? rawName,
        int? excludeProjectId,
        CancellationToken ct)
    {
        var trimmed = rawName?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(trimmed))
        {
            return (false, "Project Name is required.");
        }

        var lower = trimmed.ToLowerInvariant();
        var exists = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .AnyAsync(x =>
                x.Title != null &&
                x.Title.Trim().ToLower() == lower &&
                (!excludeProjectId.HasValue || x.Id != excludeProjectId.Value),
                ct);

        if (exists)
        {
            return (false, "A project with this name already exists. Please choose a unique Project Name.");
        }

        return (true, "Project name is available.");
    }

    // GET: api/WebsiteProjectRequests/check-domain?domain=www.mani.com&excludeId=5
    [HttpGet("check-domain")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CheckDomain(
        [FromQuery] string? domain,
        [FromQuery] int? excludeId,
        CancellationToken ct)
    {
        var result = await ValidatePrimaryDomainAsync(domain, excludeId, ct);
        return Ok(new
        {
            valid = result.IsValid,
            reserved = result.IsReserved,
            available = result.IsValid && !result.IsReserved && result.IsAvailable,
            message = result.Message
        });
    }

    // GET: api/WebsiteProjectRequests/check-project-name?name=MyStore&excludeId=5
    [HttpGet("check-project-name")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> CheckProjectName(
        [FromQuery] string? name,
        [FromQuery] int? excludeId,
        CancellationToken ct)
    {
        var result = await ValidateProjectNameAsync(name, excludeId, ct);
        return Ok(new
        {
            available = result.IsAvailable,
            message = result.Message
        });
    }

    private async Task<Website> ProvisionWebsiteWithDefaultGuideAsync(
        WebsiteProjectRequest project,
        AppUser user,
        DateTime now,
        CancellationToken ct)
    {
        var existing = await _context.Websites
            .FirstOrDefaultAsync(w => w.ProjectRequestId == project.Id, ct);
        if (existing != null)
        {
            return existing;
        }

        var baseSlug = _slugService.DeriveSlugFromDomainOrName(
            project.PrimaryDomain,
            !string.IsNullOrWhiteSpace(project.Title) ? project.Title : project.FullName);
        var uniqueSlug = await _slugService.EnsureUniqueSlugAsync(baseSlug, null, ct);

        var businessName = !string.IsNullOrWhiteSpace(project.Title)
            ? project.Title.Trim()
            : project.FullName.Trim();

        var website = new Website
        {
            ProjectRequestId = project.Id,
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            BusinessName = businessName,
            BusinessType = project.BusinessType,
            DomainName = project.PrimaryDomain ?? string.Empty,
            WebsiteSlug = uniqueSlug,
            Subdomain = uniqueSlug,
            NormalizedSubdomain = uniqueSlug,
            TemplateName = !string.IsNullOrWhiteSpace(project.SelectedTemplateId)
                ? project.SelectedTemplateId
                : "default",
            PrimaryColor = "#2563eb",
            SiteType = "subdomain",
            Status = project.Status,
            DomainStatus = "ACTIVE",
            IsPublished = true,
            CreatedAt = now,
            UpdatedAt = now
        };

        _context.Websites.Add(website);
        await _context.SaveChangesAsync(ct);

        // Seed default tenant navigation menus
        var defaultMenus = new List<WebsiteMenu>
        {
            new() { WebsiteId = website.Id, OwnerUserId = user.Id, OwnerFirebaseUid = user.FirebaseUid, Title = "Home", RouteKey = "home", SectionKey = "home", SortOrder = 1, IsVisible = true, CreatedAt = now, UpdatedAt = now },
            new() { WebsiteId = website.Id, OwnerUserId = user.Id, OwnerFirebaseUid = user.FirebaseUid, Title = "About", RouteKey = "about", SectionKey = "about", SortOrder = 2, IsVisible = true, CreatedAt = now, UpdatedAt = now },
            new() { WebsiteId = website.Id, OwnerUserId = user.Id, OwnerFirebaseUid = user.FirebaseUid, Title = "Services", RouteKey = "services", SectionKey = "services", SortOrder = 3, IsVisible = true, CreatedAt = now, UpdatedAt = now },
            new() { WebsiteId = website.Id, OwnerUserId = user.Id, OwnerFirebaseUid = user.FirebaseUid, Title = "Contact", RouteKey = "contact", SectionKey = "contact", SortOrder = 4, IsVisible = true, CreatedAt = now, UpdatedAt = now }
        };
        _context.WebsiteMenus.AddRange(defaultMenus);

        var guideCardsJson = JsonSerializer.Serialize(new[]
        {
            new { title = "1. Share Your Live Preview Link", description = $"Your website is already live at /{uniqueSlug}. Share this link with your team or customers anytime.", icon = "fa-globe" },
            new { title = "2. Open Your Admin Editor", description = $"Click Admin in the top navigation bar (or visit /{uniqueSlug}/admin) to log in and manage your website.", icon = "fa-sliders" },
            new { title = "3. Edit Sections & Content", description = "Inside Settings -> Sections, update titles, subtitles, descriptions, images, and buttons, or click Add Section.", icon = "fa-pen-to-square" },
            new { title = "4. Customize Menus & Theme", description = "Use the Menus, Theme, Header, and Footer tabs to change navigation links, brand colors, and typography.", icon = "fa-palette" },
            new { title = "5. Switch Templates Safely", description = "Pick any ready-made template in the Templates tab and back up your previous content in Content History.", icon = "fa-layer-group" },
            new { title = "6. Launch on Your Custom Domain", description = !string.IsNullOrWhiteSpace(project.PrimaryDomain) ? $"When you are ready to go live, our team will help connect {project.PrimaryDomain}." : "When you are ready to go live, our team will help connect your custom domain.", icon = "fa-rocket" }
        });

        var defaultSections = new List<WebsiteSection>
        {
            new()
            {
                WebsiteId = website.Id,
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                SectionKey = "home",
                Title = $"Welcome to {businessName}",
                Subtitle = "YOUR NEW DYSI WEBSITE IS READY",
                Description = $"Congratulations! Your website for {businessName} ({project.BusinessType}) is live at /{uniqueSlug}. Use the Admin panel to customize your hero banner, sections, menus, colors, and templates anytime.",
                ImageUrl = "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1600&q=80",
                ButtonText = "Edit This Website (Admin)",
                ButtonLink = $"/{uniqueSlug}/admin",
                LayoutType = "hero",
                IsDarkSection = true,
                BgTransparency = 40,
                IsVisible = true,
                SortOrder = 1,
                CreatedAt = now,
                UpdatedAt = now
            },
            new()
            {
                WebsiteId = website.Id,
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                SectionKey = "how-to-edit",
                Title = "How to Use & Edit Your Website",
                Subtitle = "QUICK START GUIDE",
                Description = "Follow these simple steps to customize your new website and get it ready for your customers.",
                LayoutType = "cards",
                CardsJson = guideCardsJson,
                IsDarkSection = false,
                IsVisible = true,
                SortOrder = 2,
                CreatedAt = now,
                UpdatedAt = now
            },
            new()
            {
                WebsiteId = website.Id,
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                SectionKey = "about",
                Title = $"About {businessName}",
                Subtitle = "OUR STORY",
                Description = $"Tell visitors about {businessName}, your mission, and what makes your {project.BusinessType} stand out. You can edit this text anytime from /{uniqueSlug}/admin.",
                LayoutType = "default",
                IsDarkSection = false,
                IsVisible = true,
                SortOrder = 3,
                CreatedAt = now,
                UpdatedAt = now
            },
            new()
            {
                WebsiteId = website.Id,
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                SectionKey = "services",
                Title = "Our Services",
                Subtitle = "WHAT WE OFFER",
                Description = $"Showcase your top {project.BusinessType} offerings here. Open /{uniqueSlug}/admin -> Settings -> Sections to add service cards, pricing, and photos.",
                LayoutType = "services",
                IsDarkSection = false,
                IsVisible = true,
                SortOrder = 4,
                CreatedAt = now,
                UpdatedAt = now
            },
            new()
            {
                WebsiteId = website.Id,
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                SectionKey = "contact",
                Title = "Contact Us",
                Subtitle = "GET IN TOUCH",
                Description = $"Email: {project.EmailAddress} | Phone: {project.PhoneNumber}" +
                              (!string.IsNullOrWhiteSpace(project.ContactAddress) ? $" | Address: {project.ContactAddress}" : string.Empty),
                ButtonText = "Open Admin Panel",
                ButtonLink = $"/{uniqueSlug}/admin",
                LayoutType = "contact",
                IsDarkSection = false,
                IsVisible = true,
                SortOrder = 5,
                CreatedAt = now,
                UpdatedAt = now
            }
        };

        _context.WebsiteSections.AddRange(defaultSections);

        var defaultSettings = new WebsiteSetting
        {
            WebsiteId = website.Id,
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            ScopeKey = $"website:{website.Id}",
            HeaderSettingsJson = JsonSerializer.Serialize(new
            {
                websiteName = businessName,
                logoUrl = "",
                logoAlt = $"{businessName} logo",
                logoWidth = "34px",
                logoHeight = "34px",
                headerWidth = "100%",
                headerMenuOption = "full-width"
            }),
            FooterSettingsJson = JsonSerializer.Serialize(new
            {
                companyName = businessName,
                tagline = $"{businessName} — Powered by DySi",
                copyrightText = $"© {now.Year} {businessName}. All rights reserved.",
                contactEmail = project.EmailAddress,
                contactPhone = project.PhoneNumber,
                contactAddress = project.ContactAddress ?? ""
            }),
            UpdatedAt = now
        };
        _context.WebsiteSettings.Add(defaultSettings);

        await _context.SaveChangesAsync(ct);

        return website;
    }

    // POST: api/WebsiteProjectRequests
    [HttpPost]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Create(
        [FromBody] CreateWebsiteProjectRequestDto dto,
        CancellationToken ct)
    {
        var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
        var now = DateTime.UtcNow;

        var nameCheck = await ValidateProjectNameAsync(dto.ProjectName, null, ct);
        if (!nameCheck.IsAvailable)
        {
            return Conflict(new { field = "projectName", message = nameCheck.Message });
        }

        var domainCheck = await ValidatePrimaryDomainAsync(dto.PrimaryDomain, null, ct);
        if (!domainCheck.IsValid || domainCheck.IsReserved)
        {
            return BadRequest(new { field = "primaryDomain", message = domainCheck.Message });
        }
        if (!domainCheck.IsAvailable)
        {
            return Conflict(new { field = "primaryDomain", message = domainCheck.Message });
        }

        var cleanAltDomains = dto.AlternativeDomains
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var resolvedProjectName = dto.ProjectName.Trim();

        var initialStatus = string.Equals(dto.Status?.Trim(), "Draft", StringComparison.OrdinalIgnoreCase)
            ? "Draft"
            : "New";

        var project = new WebsiteProjectRequest
        {
            OwnerUserId = user.Id,
            OwnerFirebaseUid = user.FirebaseUid,
            Title = resolvedProjectName,
            FullName = dto.FullName.Trim(),
            EmailAddress = dto.EmailAddress.Trim(),
            PhoneNumber = dto.PhoneNumber.Trim(),
            ContactAddress = dto.ContactAddress?.Trim(),
            BusinessType = dto.BusinessType.Trim(),
            PrimaryDomain = dto.PrimaryDomain?.Trim(),
            ExpectedCompletionDate = dto.ExpectedCompletionDate,
            ProjectBudget = dto.ProjectBudget,
            ProjectDescription = dto.ProjectDescription.Trim(),
            SelectedTemplateId = dto.SelectedTemplateId?.Trim(),
            SelectedPlan = string.IsNullOrWhiteSpace(dto.SelectedPlan) ? "free" : dto.SelectedPlan.Trim(),
            Status = initialStatus,
            CreatedAt = now,
            UpdatedAt = now,
            AlternativeDomains = cleanAltDomains
                .Select(x => new WebsiteProjectAlternativeDomain
                {
                    DomainName = x
                })
                .ToList()
        };

        UserProject? userProject = null;
        Website? provisionedWebsite = null;
        var strategy = _context.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _context.Database.BeginTransactionAsync(ct);

            _context.WebsiteProjectRequests.Add(project);
            await _context.SaveChangesAsync(ct);

            if (!string.Equals(initialStatus, "Draft", StringComparison.OrdinalIgnoreCase))
            {
                provisionedWebsite = await ProvisionWebsiteWithDefaultGuideAsync(project, user, now, ct);
            }

            userProject = new UserProject
            {
                OwnerUserId = user.Id,
                OwnerFirebaseUid = user.FirebaseUid,
                Name = resolvedProjectName,
                BusinessType = project.BusinessType,
                TemplateName = string.IsNullOrWhiteSpace(dto.TemplateName)
                    ? (dto.SelectedTemplateId?.Trim() ?? "Custom Website")
                    : dto.TemplateName.Trim(),
                Status = initialStatus == "Draft" ? "Draft" : "Planning",
                ProjectDataJson = JsonSerializer.Serialize(new
                {
                    projectRequestId = project.Id,
                    websiteId = provisionedWebsite?.Id,
                    websiteSlug = provisionedWebsite?.WebsiteSlug,
                    primaryDomain = project.PrimaryDomain,
                    description = project.ProjectDescription,
                    expectedCompletionDate = project.ExpectedCompletionDate,
                    projectBudget = project.ProjectBudget,
                    selectedTemplateId = project.SelectedTemplateId,
                    selectedPlan = project.SelectedPlan,
                    alternativeDomains = cleanAltDomains
                }),
                CreatedAt = now,
                UpdatedAt = now
            };

            _context.UserProjects.Add(userProject);
            await _context.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

        return CreatedAtAction(
            nameof(GetById),
            new { id = project.Id },
            new
            {
                success = true,
                message = "Project requirement saved successfully.",
                projectId = project.Id,
                userProjectId = userProject?.Id,
                projectName = project.Title,
                selectedTemplateId = project.SelectedTemplateId,
                selectedPlan = project.SelectedPlan,
                websiteId = provisionedWebsite?.Id,
                websiteSlug = provisionedWebsite?.WebsiteSlug
            });
    }

    // PUT: api/WebsiteProjectRequests/1
    [HttpPut("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] UpdateWebsiteProjectRequestDto dto,
        CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments)
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        if (!_currentUser.OwnsRecord(project.OwnerUserId, project.OwnerFirebaseUid))
        {
            return Forbid();
        }

        if (!string.IsNullOrWhiteSpace(dto.ProjectName))
        {
            var nameCheck = await ValidateProjectNameAsync(dto.ProjectName, project.Id, ct);
            if (!nameCheck.IsAvailable)
            {
                return Conflict(new { field = "projectName", message = nameCheck.Message });
            }
            project.Title = dto.ProjectName.Trim();
        }

        var domainCheck = await ValidatePrimaryDomainAsync(dto.PrimaryDomain, project.Id, ct);
        if (!domainCheck.IsValid || domainCheck.IsReserved)
        {
            return BadRequest(new { field = "primaryDomain", message = domainCheck.Message });
        }
        if (!domainCheck.IsAvailable)
        {
            return Conflict(new { field = "primaryDomain", message = domainCheck.Message });
        }

        var now = DateTime.UtcNow;
        var cleanAltDomains = dto.AlternativeDomains
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Select(x => x.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (!string.IsNullOrWhiteSpace(dto.FullName)) project.FullName = dto.FullName.Trim();
        if (!string.IsNullOrWhiteSpace(dto.EmailAddress)) project.EmailAddress = dto.EmailAddress.Trim();
        if (!string.IsNullOrWhiteSpace(dto.PhoneNumber)) project.PhoneNumber = dto.PhoneNumber.Trim();
        if (dto.ContactAddress != null) project.ContactAddress = dto.ContactAddress.Trim();

        project.BusinessType = dto.BusinessType.Trim();
        project.PrimaryDomain = dto.PrimaryDomain?.Trim();
        project.ExpectedCompletionDate = dto.ExpectedCompletionDate;
        project.ProjectBudget = dto.ProjectBudget;
        project.ProjectDescription = dto.ProjectDescription.Trim();
        if (dto.SelectedTemplateId != null) project.SelectedTemplateId = dto.SelectedTemplateId.Trim();
        if (dto.SelectedPlan != null) project.SelectedPlan = dto.SelectedPlan.Trim();

        if (!string.IsNullOrWhiteSpace(dto.Status))
        {
            var requestedStatus = dto.Status.Trim();
            if ((requestedStatus.Equals("Draft", StringComparison.OrdinalIgnoreCase) ||
                 requestedStatus.Equals("New", StringComparison.OrdinalIgnoreCase)) &&
                (project.Status.Equals("Draft", StringComparison.OrdinalIgnoreCase) ||
                 project.Status.Equals("New", StringComparison.OrdinalIgnoreCase)))
            {
                project.Status = requestedStatus.Equals("Draft", StringComparison.OrdinalIgnoreCase)
                    ? "Draft"
                    : "New";
            }
        }

        project.UpdatedAt = now;

        // Replace alternative domains
        _context.Set<WebsiteProjectAlternativeDomain>().RemoveRange(project.AlternativeDomains);
        project.AlternativeDomains = cleanAltDomains
            .Select(x => new WebsiteProjectAlternativeDomain
            {
                ProjectRequestId = project.Id,
                DomainName = x
            })
            .ToList();

        // Keep linked UserProject in sync if present
        if (project.OwnerUserId.HasValue)
        {
            var token = $"\"projectRequestId\":{project.Id}";
            var linkedUserProject = await _context.UserProjects
                .FirstOrDefaultAsync(
                    p => p.OwnerUserId == project.OwnerUserId.Value &&
                         p.ProjectDataJson != null &&
                         p.ProjectDataJson.Contains(token),
                    ct);

            if (linkedUserProject != null)
            {
                linkedUserProject.Name = project.Title ?? linkedUserProject.Name;
                linkedUserProject.BusinessType = project.BusinessType;
                if (!string.IsNullOrWhiteSpace(dto.TemplateName))
                {
                    linkedUserProject.TemplateName = dto.TemplateName.Trim();
                }
                if (project.Status == "Draft")
                {
                    linkedUserProject.Status = "Draft";
                }
                else if (linkedUserProject.Status == "Draft")
                {
                    linkedUserProject.Status = "Planning";
                }
                linkedUserProject.ProjectDataJson = JsonSerializer.Serialize(new
                {
                    projectRequestId = project.Id,
                    primaryDomain = project.PrimaryDomain,
                    description = project.ProjectDescription,
                    expectedCompletionDate = project.ExpectedCompletionDate,
                    projectBudget = project.ProjectBudget,
                    alternativeDomains = cleanAltDomains
                });
                linkedUserProject.UpdatedAt = now;
            }
        }

        await _context.SaveChangesAsync(ct);

        if (!string.Equals(project.Status, "Draft", StringComparison.OrdinalIgnoreCase))
        {
            var user = await _currentUser.GetOrCreateCurrentUserAsync(ct);
            var website = await ProvisionWebsiteWithDefaultGuideAsync(project, user, now, ct);
            project.WebsiteSlug = website.WebsiteSlug;
        }

        return Ok(project);
    }

    // GET: api/WebsiteProjectRequests/my
    [HttpGet("my")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetMine(CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var uid = _currentUser.FirebaseUid;
        var email = _currentUser.Email;

        var projects = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .Where(x =>
                (userId.HasValue && x.OwnerUserId == userId.Value) ||
                (uid != null && x.OwnerFirebaseUid == uid) ||
                (x.OwnerUserId == null && x.OwnerFirebaseUid == null && email != null && x.EmailAddress.ToLower() == email))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

        return Ok(projects);
    }

    // GET: api/WebsiteProjectRequests/1
    [HttpGet("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .FirstOrDefaultAsync(x => x.Id == id, ct);

        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        if (!_currentUser.OwnsRecord(project.OwnerUserId, project.OwnerFirebaseUid))
        {
            return Forbid();
        }

        return Ok(project);
    }

    // GET: api/WebsiteProjectRequests
    [HttpGet]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var projects = await _context.WebsiteProjectRequests
            .AsNoTracking()
            .Include(x => x.AlternativeDomains)
            .Include(x => x.Comments.OrderByDescending(c => c.CreatedAt))
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

        return Ok(projects);
    }

    // PATCH: api/WebsiteProjectRequests/1/status
    [HttpPatch("{id:int}/status")]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdateProjectStatusDto dto,
        CancellationToken ct)
    {
        var allowedStatuses = new[]
        {
            "New", "Draft", "Pending", "Under Review", "In Progress", "Completed", "Rejected", "Cancelled"
        };
        if (!allowedStatuses.Contains(dto.Status))
        {
            return BadRequest(new
            {
                message = "Invalid status. Allowed values: New, Draft, Pending, Under Review, In Progress, Completed, Rejected, Cancelled."
            });
        }

        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        project.Status = dto.Status;
        project.UpdatedAt = DateTime.UtcNow;

        // Sync or provision linked Website record when status becomes In Progress / Completed
        var linkedWebsite = await _context.Websites.FirstOrDefaultAsync(w => w.ProjectRequestId == project.Id, ct);
        var isPermitted = _slugService.IsStatusPubliclyPermitted(dto.Status);

        if (isPermitted)
        {
            if (linkedWebsite == null)
            {
                var baseSlug = _slugService.DeriveSlugFromDomainOrName(project.PrimaryDomain, project.FullName);
                var uniqueSlug = await _slugService.EnsureUniqueSlugAsync(baseSlug, null, ct);
                linkedWebsite = new Website
                {
                    ProjectRequestId = project.Id,
                    OwnerUserId = project.OwnerUserId,
                    OwnerFirebaseUid = project.OwnerFirebaseUid,
                    BusinessName = !string.IsNullOrWhiteSpace(project.Title) ? project.Title : project.FullName,
                    BusinessType = project.BusinessType,
                    DomainName = project.PrimaryDomain ?? string.Empty,
                    WebsiteSlug = uniqueSlug,
                    Subdomain = uniqueSlug,
                    NormalizedSubdomain = uniqueSlug,
                    SiteType = "subdomain",
                    Status = dto.Status,
                    DomainStatus = "ACTIVE",
                    IsPublished = true,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };
                _context.Websites.Add(linkedWebsite);
            }
            else
            {
                linkedWebsite.Status = dto.Status;
                linkedWebsite.UpdatedAt = DateTime.UtcNow;
            }
        }
        else if (linkedWebsite != null)
        {
            linkedWebsite.Status = dto.Status;
            linkedWebsite.IsPublished = false;
            linkedWebsite.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync(ct);

        return Ok(new
        {
            success = true,
            id = project.Id,
            status = project.Status,
            updatedAt = project.UpdatedAt,
            websiteId = linkedWebsite?.Id,
            websiteSlug = linkedWebsite?.WebsiteSlug,
            isPublished = linkedWebsite?.IsPublished
        });
    }

    // PATCH: api/WebsiteProjectRequests/1/assign
    [HttpPatch("{id:int}/assign")]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> AssignProject(
        int id,
        [FromBody] AssignProjectDto dto,
        CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        project.AssignedTo = string.IsNullOrWhiteSpace(dto.AssignedTo)
            ? null
            : dto.AssignedTo.Trim();
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(ct);

        return Ok(new
        {
            success = true,
            id = project.Id,
            assignedTo = project.AssignedTo,
            updatedAt = project.UpdatedAt
        });
    }

    // POST: api/WebsiteProjectRequests/1/comments
    [HttpPost("{id:int}/comments")]
    [Authorize(Policy = "SuperAdmin")]
    public async Task<IActionResult> AddComment(
        int id,
        [FromBody] AddProjectCommentDto dto,
        CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
        {
            return NotFound(new { message = "Project requirement not found." });
        }

        var comment = new WebsiteProjectComment
        {
            ProjectRequestId = id,
            AuthorName = string.IsNullOrWhiteSpace(dto.AuthorName) ? (_currentUser.DisplayName ?? "Admin") : dto.AuthorName.Trim(),
            AuthorEmail = _currentUser.Email ?? dto.AuthorEmail?.Trim(),
            CommentText = dto.CommentText.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        _context.WebsiteProjectComments.Add(comment);
        project.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(ct);

        return Ok(comment);
    }

    // DELETE: api/WebsiteProjectRequests/1
    [HttpDelete("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var project = await _context.WebsiteProjectRequests.FindAsync(new object[] { id }, ct);
        if (project == null)
            return NotFound(new { message = "Project requirement not found." });

        if (!_currentUser.OwnsRecord(project.OwnerUserId, project.OwnerFirebaseUid))
        {
            return Forbid();
        }

        var normalizedPrimary = !string.IsNullOrWhiteSpace(project.PrimaryDomain)
            ? project.PrimaryDomain.Trim().ToLowerInvariant()
            : null;

        var strategy = _context.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _context.Database.BeginTransactionAsync(ct);

            var linkedSites = await _context.Websites
                .Where(w =>
                    w.ProjectRequestId == project.Id ||
                    (w.ProjectRequestId == null &&
                     normalizedPrimary != null &&
                     w.DomainName.ToLower() == normalizedPrimary &&
                     ((project.OwnerUserId.HasValue && w.OwnerUserId == project.OwnerUserId.Value) ||
                      (!string.IsNullOrWhiteSpace(project.OwnerFirebaseUid) && w.OwnerFirebaseUid == project.OwnerFirebaseUid))))
                .ToListAsync(ct);

            var siteIds = linkedSites.Select(s => s.Id).ToList();
            var siteScopeKeys = siteIds.Select(sid => $"website:{sid}").ToList();

            if (siteIds.Count > 0)
            {
                var menus = await _context.WebsiteMenus.Where(m => m.WebsiteId.HasValue && siteIds.Contains(m.WebsiteId.Value)).ToListAsync(ct);
                _context.WebsiteMenus.RemoveRange(menus);

                var sections = await _context.WebsiteSections.Where(s => s.WebsiteId.HasValue && siteIds.Contains(s.WebsiteId.Value)).ToListAsync(ct);
                _context.WebsiteSections.RemoveRange(sections);

                var settings = await _context.WebsiteSettings.Where(s => (s.WebsiteId.HasValue && siteIds.Contains(s.WebsiteId.Value)) || siteScopeKeys.Contains(s.ScopeKey)).ToListAsync(ct);
                _context.WebsiteSettings.RemoveRange(settings);

                var history = await _context.ContentHistorySnapshots.Where(h => siteScopeKeys.Contains(h.ScopeKey)).ToListAsync(ct);
                _context.ContentHistorySnapshots.RemoveRange(history);

                _context.Websites.RemoveRange(linkedSites);
            }

            // Also remove linked UserProject if present
            var token = $"\"projectRequestId\":{project.Id}";
            var linkedUserProjects = await _context.UserProjects
                .Where(p => p.ProjectDataJson != null && p.ProjectDataJson.Contains(token))
                .ToListAsync(ct);
            if (linkedUserProjects.Count > 0)
            {
                _context.UserProjects.RemoveRange(linkedUserProjects);
            }

            _context.WebsiteProjectRequests.Remove(project);
            await _context.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        });

        return NoContent();
    }
}
