using Dysi.Api.Data;
using Dysi.Api.DTOs;
using Dysi.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var items = await _db.Products.AsNoTracking().OrderByDescending(p => p.CreatedAt).ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Create([FromBody] UpsertProductDto dto, CancellationToken ct)
    {
        var product = new Product
        {
            Name = dto.Name.Trim(),
            Description = dto.Description,
            Category = dto.Category.Trim(),
            Price = dto.Price,
            Stock = dto.Stock,
            Available = dto.Available,
            ImageUrl = dto.ImageUrl?.Trim(),
            Rating = dto.Rating,
            TagsJson = dto.TagsJson,
            Featured = dto.Featured,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.Products.Add(product);
        await _db.SaveChangesAsync(ct);
        return Ok(product);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Update(int id, [FromBody] UpsertProductDto dto, CancellationToken ct)
    {
        var product = await _db.Products.FindAsync(new object[] { id }, ct);
        if (product == null) return NotFound();

        product.Name = dto.Name.Trim();
        product.Description = dto.Description;
        product.Category = dto.Category.Trim();
        product.Price = dto.Price;
        product.Stock = dto.Stock;
        product.Available = dto.Available;
        product.ImageUrl = dto.ImageUrl?.Trim();
        product.Rating = dto.Rating;
        product.TagsJson = dto.TagsJson;
        product.Featured = dto.Featured;
        product.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(product);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var product = await _db.Products.FindAsync(new object[] { id }, ct);
        if (product == null) return NotFound();

        _db.Products.Remove(product);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpGet("orders")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> GetOrders(CancellationToken ct)
    {
        var orders = await _db.Orders.AsNoTracking().OrderByDescending(o => o.CreatedAt).ToListAsync(ct);
        return Ok(orders);
    }
}
