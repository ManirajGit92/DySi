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
public class BookingsController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly ICurrentUserService _currentUser;

    public BookingsController(AppDbContext db, ICurrentUserService currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // GET: api/bookings (Admin sees all)
    [HttpGet]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var bookings = await _db.Bookings.AsNoTracking().OrderByDescending(b => b.CreatedAt).ToListAsync(ct);
        return Ok(bookings);
    }

    // GET: api/bookings/my (Authenticated user sees own bookings)
    [HttpGet("my")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> GetMine(CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var uid = _currentUser.FirebaseUid;
        var email = _currentUser.Email;

        var bookings = await _db.Bookings.AsNoTracking()
            .Where(b =>
                (userId.HasValue && b.OwnerUserId == userId.Value) ||
                (uid != null && b.OwnerFirebaseUid == uid) ||
                (email != null && b.Email == email))
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync(ct);

        return Ok(bookings);
    }

    // POST: api/bookings (Guest or authenticated booking creation)
    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Create([FromBody] UpsertBookingDto dto, CancellationToken ct)
    {
        var booking = new Booking
        {
            OwnerUserId = _currentUser.IsAuthenticated ? _currentUser.UserId : null,
            OwnerFirebaseUid = _currentUser.IsAuthenticated ? _currentUser.FirebaseUid : null,
            BookingCode = string.IsNullOrWhiteSpace(dto.BookingCode) ? $"DYSI-{DateTime.UtcNow:yyyyMMddHHmmss}" : dto.BookingCode.Trim(),
            FullName = dto.FullName.Trim(),
            MobileNumber = dto.MobileNumber.Trim(),
            Email = dto.Email.Trim().ToLowerInvariant(),
            AadhaarNumber = dto.AadhaarNumber?.Trim(),
            PickupLocation = dto.PickupLocation.Trim(),
            DropLocation = dto.DropLocation.Trim(),
            Address = dto.Address?.Trim(),
            Passengers = dto.Passengers,
            TravelDate = dto.TravelDate.Trim(),
            ReturnDate = dto.ReturnDate?.Trim(),
            BusType = dto.BusType.Trim(),
            PackageName = dto.PackageName.Trim(),
            PackageImageUrl = dto.PackageImageUrl?.Trim(),
            SpecialRequests = dto.SpecialRequests?.Trim(),
            PaymentMethod = dto.PaymentMethod.Trim(),
            BookingStatus = dto.BookingStatus.Trim(),
            PaymentStatus = dto.PaymentStatus.Trim(),
            SelectedSeatsJson = dto.SelectedSeatsJson,
            TotalFare = dto.TotalFare,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync(ct);
        return Ok(booking);
    }

    // PUT: api/bookings/{id}
    [HttpPut("{id:int}")]
    [Authorize(Policy = "NotRestricted")]
    public async Task<IActionResult> Update(int id, [FromBody] UpsertBookingDto dto, CancellationToken ct)
    {
        var booking = await _db.Bookings.FindAsync(new object[] { id }, ct);
        if (booking == null) return NotFound();

        if (!_currentUser.IsAdmin &&
            !_currentUser.OwnsRecord(booking.OwnerUserId, booking.OwnerFirebaseUid) &&
            !string.Equals(booking.Email, _currentUser.Email, StringComparison.OrdinalIgnoreCase))
        {
            return Forbid();
        }

        booking.FullName = dto.FullName.Trim();
        booking.MobileNumber = dto.MobileNumber.Trim();
        booking.Email = dto.Email.Trim().ToLowerInvariant();
        booking.AadhaarNumber = dto.AadhaarNumber?.Trim();
        booking.PickupLocation = dto.PickupLocation.Trim();
        booking.DropLocation = dto.DropLocation.Trim();
        booking.Address = dto.Address?.Trim();
        booking.Passengers = dto.Passengers;
        booking.TravelDate = dto.TravelDate.Trim();
        booking.ReturnDate = dto.ReturnDate?.Trim();
        booking.BusType = dto.BusType.Trim();
        booking.PackageName = dto.PackageName.Trim();
        booking.PackageImageUrl = dto.PackageImageUrl?.Trim();
        booking.SpecialRequests = dto.SpecialRequests?.Trim();
        booking.PaymentMethod = dto.PaymentMethod.Trim();
        booking.BookingStatus = dto.BookingStatus.Trim();
        booking.PaymentStatus = dto.PaymentStatus.Trim();
        booking.SelectedSeatsJson = dto.SelectedSeatsJson;
        booking.TotalFare = dto.TotalFare;
        booking.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(booking);
    }

    // DELETE: api/bookings/{id}
    [HttpDelete("{id:int}")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var booking = await _db.Bookings.FindAsync(new object[] { id }, ct);
        if (booking == null) return NotFound();

        _db.Bookings.Remove(booking);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    // POST: api/bookings/{id}/complete-payment
    [HttpPost("{id:int}/complete-payment")]
    [AllowAnonymous]
    public async Task<IActionResult> CompletePayment(int id, [FromBody] CompletePaymentDto dto, CancellationToken ct)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        Booking? updatedBooking = null;

        await strategy.ExecuteAsync(async () =>
        {
            await using var tx = await _db.Database.BeginTransactionAsync(ct);

            var booking = await _db.Bookings.FindAsync(new object[] { id }, ct);
            if (booking == null)
                return;

            booking.PaymentStatus = "Completed";
            booking.BookingStatus = "Confirmed";
            booking.UpdatedAt = DateTime.UtcNow;

            var sessionHolds = await _db.SeatHolds.Where(h => h.SessionId == dto.SessionId).ToListAsync(ct);
            _db.SeatHolds.RemoveRange(sessionHolds);

            await _db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            updatedBooking = booking;
        });

        if (updatedBooking == null) return NotFound();
        return Ok(updatedBooking);
    }

    // GET: api/bookings/occupied-seats (public non-PII seat occupancy projection)
    [HttpGet("occupied-seats")]
    [AllowAnonymous]
    public async Task<IActionResult> GetOccupiedSeats(CancellationToken ct)
    {
        var items = await _db.Bookings.AsNoTracking()
            .Where(b => b.BookingStatus != "Cancelled")
            .Select(b => new
            {
                id = b.Id,
                bookingId = b.BookingCode,
                packageName = b.PackageName,
                busType = b.BusType,
                travelDate = b.TravelDate,
                seatsJson = b.SelectedSeatsJson,
                bookingStatus = b.BookingStatus
            })
            .ToListAsync(ct);

        return Ok(items);
    }

    // ── Seat Holds ──

    [HttpGet("seat-holds")]
    [AllowAnonymous]
    public async Task<IActionResult> GetActiveHolds(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var holds = await _db.SeatHolds.AsNoTracking()
            .Where(h => h.ExpiresAt > now)
            .ToListAsync(ct);
        return Ok(holds);
    }

    [HttpPost("seat-holds")]
    [AllowAnonymous]
    public async Task<IActionResult> HoldSeat([FromBody] CreateSeatHoldDto dto, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var hold = new SeatHold
        {
            PackageName = dto.PackageName.Trim(),
            BusType = dto.BusType.Trim(),
            TravelDate = dto.TravelDate.Trim(),
            Seat = dto.Seat.Trim(),
            SessionId = dto.SessionId.Trim(),
            OwnerFirebaseUid = _currentUser.IsAuthenticated ? _currentUser.FirebaseUid : null,
            HeldAt = now,
            ExpiresAt = now.AddMinutes(5)
        };
        _db.SeatHolds.Add(hold);
        await _db.SaveChangesAsync(ct);
        return Ok(hold);
    }

    [HttpDelete("seat-holds/{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> ReleaseSeat(int id, CancellationToken ct)
    {
        var hold = await _db.SeatHolds.FindAsync(new object[] { id }, ct);
        if (hold != null)
        {
            _db.SeatHolds.Remove(hold);
            await _db.SaveChangesAsync(ct);
        }
        return NoContent();
    }

    [HttpDelete("seat-holds/session/{sessionId}")]
    [AllowAnonymous]
    public async Task<IActionResult> ReleaseSessionSeats(string sessionId, CancellationToken ct)
    {
        var holds = await _db.SeatHolds.Where(h => h.SessionId == sessionId).ToListAsync(ct);
        if (holds.Count > 0)
        {
            _db.SeatHolds.RemoveRange(holds);
            await _db.SaveChangesAsync(ct);
        }
        return NoContent();
    }

    // ── Booking Settings & Notification Logs ──

    [HttpGet("settings")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSettings(CancellationToken ct)
    {
        var setting = await _db.BookingSettings.AsNoTracking().FirstOrDefaultAsync(s => s.ConfigKey == "current", ct);
        return Ok(setting);
    }

    [HttpPut("settings")]
    [Authorize(Policy = "Admin")]
    public async Task<IActionResult> SaveSettings([FromBody] UpsertBookingSettingsDto dto, CancellationToken ct)
    {
        var setting = await _db.BookingSettings.FirstOrDefaultAsync(s => s.ConfigKey == "current", ct);
        if (setting == null)
        {
            setting = new BookingSetting { ConfigKey = "current" };
            _db.BookingSettings.Add(setting);
        }
        setting.FieldsJson = dto.FieldsJson;
        setting.SeatLayoutJson = dto.SeatLayoutJson;
        setting.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(setting);
    }

    [HttpPost("notifications")]
    [AllowAnonymous]
    public async Task<IActionResult> LogNotification([FromBody] CreateNotificationLogDto dto, CancellationToken ct)
    {
        var log = new NotificationLog
        {
            BookingCode = dto.BookingCode?.Trim(),
            Type = dto.Type.Trim(),
            Recipient = dto.Recipient.Trim(),
            Subject = dto.Subject?.Trim(),
            Message = dto.Message,
            Status = dto.Status.Trim(),
            Error = dto.Error,
            ResponseJson = dto.ResponseJson,
            SentAt = DateTime.UtcNow
        };
        _db.NotificationLogs.Add(log);
        await _db.SaveChangesAsync(ct);
        return Ok(log);
    }
}
