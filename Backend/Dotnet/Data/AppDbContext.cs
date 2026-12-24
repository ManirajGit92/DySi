using Microsoft.EntityFrameworkCore;
using Dysi.Api.Models;

namespace Dysi.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    // Core website & project request tables (existing)
    public DbSet<Website> Websites => Set<Website>();
    public DbSet<WebsiteProjectRequest> WebsiteProjectRequests => Set<WebsiteProjectRequest>();
    public DbSet<WebsiteProjectAlternativeDomain> AlternativeDomains => Set<WebsiteProjectAlternativeDomain>();
    public DbSet<WebsiteProjectComment> WebsiteProjectComments => Set<WebsiteProjectComment>();

    // Identity, RBAC & user preferences
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<UserRefreshToken> UserRefreshTokens => Set<UserRefreshToken>();
    public DbSet<AccessControlLog> AccessControlLogs => Set<AccessControlLog>();
    public DbSet<UserPreference> UserPreferences => Set<UserPreference>();

    // Website CMS content & settings
    public DbSet<WebsiteMenu> WebsiteMenus => Set<WebsiteMenu>();
    public DbSet<WebsiteSection> WebsiteSections => Set<WebsiteSection>();
    public DbSet<WebsiteSetting> WebsiteSettings => Set<WebsiteSetting>();
    public DbSet<ContentHistorySnapshot> ContentHistorySnapshots => Set<ContentHistorySnapshot>();
    public DbSet<WebsiteCustomPage> WebsiteCustomPages => Set<WebsiteCustomPage>();

    // Customer workspace
    public DbSet<UserProject> UserProjects => Set<UserProject>();
    public DbSet<SupportChat> SupportChats => Set<SupportChat>();

    // Commerce, bookings & notifications
    public DbSet<Product> Products => Set<Product>();
    public DbSet<OrderRecord> Orders => Set<OrderRecord>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<SeatHold> SeatHolds => Set<SeatHold>();
    public DbSet<BookingSetting> BookingSettings => Set<BookingSetting>();
    public DbSet<NotificationLog> NotificationLogs => Set<NotificationLog>();

    // Feedback, assistant & gym portal
    public DbSet<FeedbackQuestion> FeedbackQuestions => Set<FeedbackQuestion>();
    public DbSet<FeedbackResponse> FeedbackResponses => Set<FeedbackResponse>();
    public DbSet<AgentConfig> AgentConfigs => Set<AgentConfig>();
    public DbSet<GymMemberWorkspace> GymMemberWorkspaces => Set<GymMemberWorkspace>();
    public DbSet<MediaFile> MediaFiles => Set<MediaFile>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Users & Preferences
        modelBuilder.Entity<AppUser>(entity =>
        {
            entity.ToTable("Users");
            entity.HasIndex(x => x.GoogleSubjectId)
                .IsUnique()
                .HasFilter("[GoogleSubjectId] IS NOT NULL");
            entity.HasIndex(x => x.FirebaseUid)
                .IsUnique()
                .HasFilter("[FirebaseUid] IS NOT NULL");
            entity.HasIndex(x => x.Email).IsUnique();
            entity.HasOne(x => x.Preference)
                .WithOne(x => x.User)
                .HasForeignKey<UserPreference>(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<UserRefreshToken>(entity =>
        {
            entity.HasIndex(x => x.TokenHash).IsUnique();
            entity.HasIndex(x => x.UserId);
            entity.HasOne(x => x.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<AccessControlLog>(entity =>
        {
            entity.HasIndex(x => x.TargetEmail);
            entity.HasIndex(x => x.CreatedAt);
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        // Websites
        modelBuilder.Entity<Website>(entity =>
        {
            entity.HasOne(x => x.OwnerUser)
                .WithMany()
                .HasForeignKey(x => x.OwnerUserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(x => x.ProjectRequest)
                .WithMany()
                .HasForeignKey(x => x.ProjectRequestId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(x => x.OwnerFirebaseUid);
            entity.HasIndex(x => x.WebsiteSlug)
                .IsUnique()
                .HasFilter("[WebsiteSlug] IS NOT NULL");
            entity.HasIndex(x => x.ProjectRequestId)
                .IsUnique()
                .HasFilter("[ProjectRequestId] IS NOT NULL");
            entity.HasIndex(x => x.NormalizedSubdomain)
                .IsUnique()
                .HasFilter("[NormalizedSubdomain] IS NOT NULL");
            entity.HasIndex(x => x.NormalizedDomain)
                .IsUnique()
                .HasFilter("[NormalizedDomain] IS NOT NULL");
            entity.HasIndex(x => x.FirebaseDocId)
                .IsUnique()
                .HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        // WebsiteProjectRequests
        modelBuilder.Entity<WebsiteProjectRequest>(entity =>
        {
            entity.Property(x => x.ProjectBudget).HasColumnType("decimal(18,2)");

            entity.HasOne(x => x.OwnerUser)
                .WithMany()
                .HasForeignKey(x => x.OwnerUserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasMany(x => x.AlternativeDomains)
                .WithOne(x => x.ProjectRequest)
                .HasForeignKey(x => x.ProjectRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(x => x.Comments)
                .WithOne(x => x.ProjectRequest)
                .HasForeignKey(x => x.ProjectRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => x.OwnerFirebaseUid);
            entity.HasIndex(x => x.Status);
            entity.HasIndex(x => x.FirebaseDocId)
                .IsUnique()
                .HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        // CMS Menus, Sections & Settings
        modelBuilder.Entity<WebsiteMenu>(entity =>
        {
            entity.HasOne(x => x.Website)
                .WithMany()
                .HasForeignKey(x => x.WebsiteId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(x => new { x.OwnerFirebaseUid, x.SortOrder });
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<WebsiteSection>(entity =>
        {
            entity.HasOne(x => x.Website)
                .WithMany()
                .HasForeignKey(x => x.WebsiteId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(x => new { x.OwnerFirebaseUid, x.SortOrder });
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<WebsiteSetting>(entity =>
        {
            entity.HasOne(x => x.Website)
                .WithMany()
                .HasForeignKey(x => x.WebsiteId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(x => x.ScopeKey).IsUnique();
        });

        modelBuilder.Entity<ContentHistorySnapshot>(entity =>
        {
            entity.HasIndex(x => new { x.ScopeKey, x.CreatedAt });
        });

        modelBuilder.Entity<WebsiteCustomPage>(entity =>
        {
            entity.HasOne(x => x.Website)
                .WithMany()
                .HasForeignKey(x => x.WebsiteId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(x => x.OwnerUserId);
            entity.HasIndex(x => new { x.ScopeKey, x.RouteSlug }).IsUnique();
        });

        // Customer Workspace
        modelBuilder.Entity<UserProject>(entity =>
        {
            entity.HasOne(x => x.OwnerUser)
                .WithMany()
                .HasForeignKey(x => x.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => x.OwnerFirebaseUid);
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<SupportChat>(entity =>
        {
            entity.HasOne(x => x.OwnerUser)
                .WithMany()
                .HasForeignKey(x => x.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => x.OwnerFirebaseUid);
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        // Commerce & Bookings
        modelBuilder.Entity<Product>(entity =>
        {
            entity.Property(x => x.Price).HasColumnType("decimal(18,2)");
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<OrderRecord>(entity =>
        {
            entity.ToTable("Orders");
            entity.Property(x => x.Total).HasColumnType("decimal(18,2)");
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<Booking>(entity =>
        {
            entity.Property(x => x.TotalFare).HasColumnType("decimal(18,2)");
            entity.HasIndex(x => x.Email);
            entity.HasIndex(x => x.OwnerFirebaseUid);
            entity.HasIndex(x => new { x.PackageName, x.BusType, x.TravelDate });
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<SeatHold>(entity =>
        {
            entity.HasIndex(x => x.SessionId);
            entity.HasIndex(x => x.ExpiresAt);
        });

        modelBuilder.Entity<BookingSetting>(entity =>
        {
            entity.HasIndex(x => x.ConfigKey).IsUnique();
        });

        modelBuilder.Entity<NotificationLog>(entity =>
        {
            entity.HasIndex(x => x.BookingCode);
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        // Feedback, AgentConfig & Gym
        modelBuilder.Entity<FeedbackQuestion>(entity =>
        {
            entity.HasIndex(x => x.QuestionKey).IsUnique();
            entity.HasIndex(x => x.SortOrder);
        });

        modelBuilder.Entity<FeedbackResponse>(entity =>
        {
            entity.HasIndex(x => x.SubmittedAt);
            entity.HasIndex(x => x.FirebaseDocId).IsUnique().HasFilter("[FirebaseDocId] IS NOT NULL");
        });

        modelBuilder.Entity<AgentConfig>(entity =>
        {
            entity.HasIndex(x => x.ConfigKey).IsUnique();
        });

        modelBuilder.Entity<GymMemberWorkspace>(entity =>
        {
            entity.HasOne(x => x.OwnerUser)
                .WithMany()
                .HasForeignKey(x => x.OwnerUserId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(x => x.OwnerUserId).IsUnique();
            entity.HasIndex(x => x.OwnerFirebaseUid)
                .IsUnique()
                .HasFilter("[OwnerFirebaseUid] IS NOT NULL");
        });

        modelBuilder.Entity<MediaFile>(entity =>
        {
            entity.HasIndex(x => x.OwnerFirebaseUid);
        });
    }
}
