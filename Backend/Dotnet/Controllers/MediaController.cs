using Dysi.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dysi.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "NotRestricted")]
public class MediaController : ControllerBase
{
    private readonly IMediaStorageService _storage;
    private readonly ICurrentUserService _currentUser;

    public MediaController(IMediaStorageService storage, ICurrentUserService currentUser)
    {
        _storage = storage;
        _currentUser = currentUser;
    }

    [HttpPost("upload")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file, CancellationToken ct)
    {
        try
        {
            var baseUrl = $"{Request.Scheme}://{Request.Host}";
            var saved = await _storage.SaveAsync(file, _currentUser.UserId, _currentUser.FirebaseUid, baseUrl, ct);
            return Ok(new
            {
                id = saved.Id,
                fileName = saved.FileName,
                contentType = saved.ContentType,
                sizeBytes = saved.SizeBytes,
                url = saved.Url
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
