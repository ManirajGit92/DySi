using Microsoft.EntityFrameworkCore;
using DynamicWebsite.Api.Models;

namespace DynamicWebsite.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(
        DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Website> Websites => Set<Website>();
}