using Microsoft.EntityFrameworkCore;
using Dysi.Api.Models;

namespace Dysi.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(
        DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }
    
    public DbSet<Website> Websites => Set<Website>();

    public DbSet<WebsiteProjectRequest> WebsiteProjectRequests
        => Set<WebsiteProjectRequest>();

    public DbSet<WebsiteProjectAlternativeDomain> AlternativeDomains
        => Set<WebsiteProjectAlternativeDomain>();

    public DbSet<WebsiteProjectComment> WebsiteProjectComments
        => Set<WebsiteProjectComment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<WebsiteProjectRequest>()
            .Property(x => x.ProjectBudget)
            .HasColumnType("decimal(18,2)");

        modelBuilder.Entity<WebsiteProjectRequest>()
            .HasMany(x => x.AlternativeDomains)
            .WithOne(x => x.ProjectRequest)
            .HasForeignKey(x => x.ProjectRequestId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<WebsiteProjectRequest>()
            .HasMany(x => x.Comments)
            .WithOne(x => x.ProjectRequest)
            .HasForeignKey(x => x.ProjectRequestId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
