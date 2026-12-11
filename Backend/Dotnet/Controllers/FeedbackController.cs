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
public class FeedbackController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public FeedbackController(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    [HttpGet("questions")]
    [AllowAnonymous]
    public async Task<IActionResult> GetQuestions(CancellationToken ct)
    {
        var items = await _db.FeedbackQuestions.AsNoTracking().OrderBy(q => q.SortOrder).ToListAsync(ct);
        return Ok(items);
    }

    [HttpPost("questions")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> UpsertQuestion([FromBody] UpsertFeedbackQuestionDto dto, CancellationToken ct)
    {
        var key = string.IsNullOrWhiteSpace(dto.QuestionKey) ? Guid.NewGuid().ToString("N") : dto.QuestionKey.Trim();
        var existing = await _db.FeedbackQuestions.FirstOrDefaultAsync(q => q.QuestionKey == key, ct);
        if (existing == null)
        {
            existing = new FeedbackQuestion { QuestionKey = key, CreatedAt = DateTime.UtcNow };
            _db.FeedbackQuestions.Add(existing);
        }

        existing.QuestionText = dto.QuestionText.Trim();
        existing.Type = dto.Type.Trim();
        existing.SortOrder = dto.SortOrder;
        existing.OptionsJson = dto.OptionsJson;
        existing.AllowCustomText = dto.AllowCustomText;
        existing.Required = dto.Required;
        existing.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(existing);
    }

    [HttpDelete("questions/{id:int}")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> DeleteQuestion(int id, CancellationToken ct)
    {
        var item = await _db.FeedbackQuestions.FindAsync(new object[] { id }, ct);
        if (item == null) return NotFound();
        _db.FeedbackQuestions.Remove(item);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("questions")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> ClearQuestions(CancellationToken ct)
    {
        var all = await _db.FeedbackQuestions.ToListAsync(ct);
        _db.FeedbackQuestions.RemoveRange(all);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("responses")]
    [AllowAnonymous]
    public async Task<IActionResult> SubmitResponse([FromBody] SubmitFeedbackResponseDto dto, CancellationToken ct)
    {
        var response = new FeedbackResponse
        {
            OwnerFirebaseUid = _currentUser.IsAuthenticated ? _currentUser.FirebaseUid : null,
            UserEmail = _currentUser.IsAuthenticated ? _currentUser.Email : "anonymous",
            AnswersJson = dto.AnswersJson,
            SubmittedAt = DateTime.UtcNow
        };
        _db.FeedbackResponses.Add(response);
        await _db.SaveChangesAsync(ct);
        return Ok(response);
    }

    [HttpGet("responses")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> GetResponses(CancellationToken ct)
    {
        var items = await _db.FeedbackResponses.AsNoTracking().OrderByDescending(r => r.SubmittedAt).ToListAsync(ct);
        return Ok(items);
    }

    [HttpDelete("responses")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> ClearResponses(CancellationToken ct)
    {
        var all = await _db.FeedbackResponses.ToListAsync(ct);
        _db.FeedbackResponses.RemoveRange(all);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }
}
