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
}