using System.ComponentModel.DataAnnotations;

namespace Dysi.Api.DTOs;

public class UpsertProductDto
{
    [Required, MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Category { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public int Stock { get; set; }

    public bool Available { get; set; } = true;

    [MaxLength(1000)]
    public string? ImageUrl { get; set; }

    public double Rating { get; set; } = 4.6;

    public string? TagsJson { get; set; }

    public bool Featured { get; set; }
}

public class UpsertBookingDto
{
    [MaxLength(100)]
    public string? BookingCode { get; set; }

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string MobileNumber { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(200)]
    public string Email { get; set; } = string.Empty;

    [MaxLength(50)]
    public string? AadhaarNumber { get; set; }

    [MaxLength(200)]
    public string PickupLocation { get; set; } = string.Empty;

    [MaxLength(200)]
    public string DropLocation { get; set; } = string.Empty;

    public string? Address { get; set; }

    [Range(1, 100)]
    public int Passengers { get; set; } = 1;

    [Required, MaxLength(30)]
    public string TravelDate { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? ReturnDate { get; set; }

    [MaxLength(100)]
    public string BusType { get; set; } = string.Empty;

    [MaxLength(200)]
    public string PackageName { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? PackageImageUrl { get; set; }

    public string? SpecialRequests { get; set; }

    [MaxLength(50)]
    public string PaymentMethod { get; set; } = string.Empty;

    [MaxLength(50)]
    public string BookingStatus { get; set; } = "Pending";

    [MaxLength(50)]
    public string PaymentStatus { get; set; } = "Pending";

    public string SelectedSeatsJson { get; set; } = "[]";

    public decimal TotalFare { get; set; }
}

public class CreateSeatHoldDto
{
    [Required, MaxLength(200)]
    public string PackageName { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string BusType { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string TravelDate { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Seat { get; set; } = string.Empty;

    [Required, MaxLength(128)]
    public string SessionId { get; set; } = string.Empty;
}

public class CompletePaymentDto
{
    [Required, MaxLength(128)]
    public string SessionId { get; set; } = string.Empty;
}

public class UpsertBookingSettingsDto
{
    [Required]
    public string FieldsJson { get; set; } = "[]";

    [Required]
    public string SeatLayoutJson { get; set; } = "{}";
}

public class CreateNotificationLogDto
{
    [MaxLength(100)]
    public string? BookingCode { get; set; }

    [Required, MaxLength(20)]
    public string Type { get; set; } = "email";

    [Required, MaxLength(200)]
    public string Recipient { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? Subject { get; set; }

    [Required]
    public string Message { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Status { get; set; } = "delivered";

    public string? Error { get; set; }
    public string? ResponseJson { get; set; }
}
