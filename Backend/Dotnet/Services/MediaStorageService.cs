using Dysi.Api.Data;
using Dysi.Api.Models;

namespace Dysi.Api.Services;

public interface IMediaStorageService
{
    Task<MediaFile> SaveAsync(IFormFile file, int? ownerUserId, string? ownerFirebaseUid, string baseUrl, CancellationToken ct = default);
}

public class LocalMediaStorageService : IMediaStorageService
{
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".pdf", ".txt", ".csv"
    };

    private const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

    private readonly IWebHostEnvironment _env;
    private readonly AppDbContext _db;

    public LocalMediaStorageService(IWebHostEnvironment env, AppDbContext db)
    {
        _env = env;
        _db = db;
    }

    public async Task<MediaFile> SaveAsync(IFormFile file, int? ownerUserId, string? ownerFirebaseUid, string baseUrl, CancellationToken ct = default)
    {
        if (file == null || file.Length == 0)
            throw new ArgumentException("File is empty.");

        if (file.Length > MaxFileSizeBytes)
            throw new ArgumentException("File exceeds maximum allowed size of 10 MB.");

        var ext = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
            throw new ArgumentException($"Unsupported file type '{ext}'.");

        var webRoot = string.IsNullOrWhiteSpace(_env.WebRootPath)
            ? Path.Combine(_env.ContentRootPath, "wwwroot")
            : _env.WebRootPath;

        var uploadDir = Path.Combine(webRoot, "uploads");
        Directory.CreateDirectory(uploadDir);

        var storedFileName = $"{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
        var fullPath = Path.Combine(uploadDir, storedFileName);

        await using (var stream = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None))
        {
            await file.CopyToAsync(stream, ct);
        }

        var publicUrl = $"{baseUrl.TrimEnd('/')}/uploads/{storedFileName}";

        var record = new MediaFile
        {
            OwnerUserId = ownerUserId,
            OwnerFirebaseUid = ownerFirebaseUid,
            FileName = Path.GetFileName(file.FileName),
            StoredFileName = storedFileName,
            ContentType = string.IsNullOrWhiteSpace(file.ContentType) ? "application/octet-stream" : file.ContentType,
            SizeBytes = file.Length,
            Url = publicUrl,
            CreatedAt = DateTime.UtcNow
        };

        _db.MediaFiles.Add(record);
        await _db.SaveChangesAsync(ct);

        return record;
    }
}
