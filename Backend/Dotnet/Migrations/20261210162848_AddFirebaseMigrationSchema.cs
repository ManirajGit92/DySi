using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddFirebaseMigrationSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DomainStatus",
                table: "Websites",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "FirebaseDocId",
                table: "Websites",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NormalizedDomain",
                table: "Websites",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "NormalizedSubdomain",
                table: "Websites",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OwnerFirebaseUid",
                table: "Websites",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "Websites",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SiteType",
                table: "Websites",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "Websites",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Subdomain",
                table: "Websites",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Websites",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FirebaseDocId",
                table: "WebsiteProjectRequests",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OwnerFirebaseUid",
                table: "WebsiteProjectRequests",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "WebsiteProjectRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Title",
                table: "WebsiteProjectRequests",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.CreateTable(
                name: "AccessControlLogs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TargetEmail = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Action = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PerformedBy = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AccessControlLogs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AgentConfigs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ConfigKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ConfigJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AgentConfigs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Bookings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    BookingCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    FullName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    MobileNumber = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    AadhaarNumber = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    PickupLocation = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    DropLocation = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Address = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Passengers = table.Column<int>(type: "int", nullable: false),
                    TravelDate = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    ReturnDate = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    BusType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PackageName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    PackageImageUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    SpecialRequests = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PaymentMethod = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    BookingStatus = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    PaymentStatus = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SelectedSeatsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    TotalFare = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Bookings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "BookingSettings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ConfigKey = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    FieldsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    SeatLayoutJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookingSettings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "FeedbackQuestions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    QuestionKey = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    QuestionText = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Type = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    OptionsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    AllowCustomText = table.Column<bool>(type: "bit", nullable: false),
                    Required = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeedbackQuestions", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "FeedbackResponses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    UserEmail = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    AnswersJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    SubmittedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FeedbackResponses", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "MediaFiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    FileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: false),
                    StoredFileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: false),
                    ContentType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SizeBytes = table.Column<long>(type: "bigint", nullable: false),
                    Url = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MediaFiles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "NotificationLogs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BookingCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Recipient = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Subject = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    Message = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Error = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ResponseJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    SentAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NotificationLogs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Orders",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    Customer = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Product = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Total = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    OrderDate = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Items = table.Column<int>(type: "int", nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Orders", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Products",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Category = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Price = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    Stock = table.Column<int>(type: "int", nullable: false),
                    Available = table.Column<bool>(type: "bit", nullable: false),
                    ImageUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Rating = table.Column<double>(type: "float", nullable: false),
                    TagsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Featured = table.Column<bool>(type: "bit", nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Products", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "SeatHolds",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PackageName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    BusType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TravelDate = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Seat = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    SessionId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    HeldAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SeatHolds", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    DisplayName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    PhotoUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ContactAddress = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    AuthProvider = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    IsAdmin = table.Column<bool>(type: "bit", nullable: false),
                    IsSuperAdmin = table.Column<bool>(type: "bit", nullable: false),
                    IsRestricted = table.Column<bool>(type: "bit", nullable: false),
                    SectionPermissionsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ProfileDataJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LastLoginAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "WebsiteMenus",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WebsiteId = table.Column<int>(type: "int", nullable: true),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    Title = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    RouteKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SectionKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    IsVisible = table.Column<bool>(type: "bit", nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebsiteMenus", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebsiteMenus_Websites_WebsiteId",
                        column: x => x.WebsiteId,
                        principalTable: "Websites",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "WebsiteSections",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WebsiteId = table.Column<int>(type: "int", nullable: true),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    SectionKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    Subtitle = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ImageUrl = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    ButtonText = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    ButtonLink = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    BackgroundColor = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    TextColor = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    FontFamily = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    FontSize = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    LayoutType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    IsDarkSection = table.Column<bool>(type: "bit", nullable: false),
                    IsVisible = table.Column<bool>(type: "bit", nullable: false),
                    SortOrder = table.Column<int>(type: "int", nullable: false),
                    BgTransparency = table.Column<int>(type: "int", nullable: true),
                    CardsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FaqsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    GalleryJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    SlidesJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebsiteSections", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebsiteSections_Websites_WebsiteId",
                        column: x => x.WebsiteId,
                        principalTable: "Websites",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "WebsiteSettings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WebsiteId = table.Column<int>(type: "int", nullable: true),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    ScopeKey = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    ThemeSettingsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    HeaderSettingsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FooterSettingsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebsiteSettings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebsiteSettings_Websites_WebsiteId",
                        column: x => x.WebsiteId,
                        principalTable: "Websites",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "GymMemberWorkspaces",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerUserId = table.Column<int>(type: "int", nullable: false),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    WorkspaceJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GymMemberWorkspaces", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GymMemberWorkspaces_Users_OwnerUserId",
                        column: x => x.OwnerUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SupportChats",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerUserId = table.Column<int>(type: "int", nullable: false),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Subject = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    MessagesJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SupportChats", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SupportChats_Users_OwnerUserId",
                        column: x => x.OwnerUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserPreferences",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    DefaultBookingInfoJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    ColumnPreferencesJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    AdminColumnPreferencesJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserPreferences", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UserPreferences_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserProjects",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerUserId = table.Column<int>(type: "int", nullable: false),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    BusinessType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TemplateName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ProjectDataJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FirebaseDocId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserProjects", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UserProjects_Users_OwnerUserId",
                        column: x => x.OwnerUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Websites_FirebaseDocId",
                table: "Websites",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Websites_NormalizedDomain",
                table: "Websites",
                column: "NormalizedDomain",
                unique: true,
                filter: "[NormalizedDomain] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Websites_NormalizedSubdomain",
                table: "Websites",
                column: "NormalizedSubdomain",
                unique: true,
                filter: "[NormalizedSubdomain] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Websites_OwnerFirebaseUid",
                table: "Websites",
                column: "OwnerFirebaseUid");

            migrationBuilder.CreateIndex(
                name: "IX_Websites_OwnerUserId",
                table: "Websites",
                column: "OwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteProjectRequests_FirebaseDocId",
                table: "WebsiteProjectRequests",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteProjectRequests_OwnerFirebaseUid",
                table: "WebsiteProjectRequests",
                column: "OwnerFirebaseUid");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteProjectRequests_OwnerUserId",
                table: "WebsiteProjectRequests",
                column: "OwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteProjectRequests_Status",
                table: "WebsiteProjectRequests",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_AccessControlLogs_CreatedAt",
                table: "AccessControlLogs",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_AccessControlLogs_FirebaseDocId",
                table: "AccessControlLogs",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_AccessControlLogs_TargetEmail",
                table: "AccessControlLogs",
                column: "TargetEmail");

            migrationBuilder.CreateIndex(
                name: "IX_AgentConfigs_ConfigKey",
                table: "AgentConfigs",
                column: "ConfigKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_Email",
                table: "Bookings",
                column: "Email");

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_FirebaseDocId",
                table: "Bookings",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_OwnerFirebaseUid",
                table: "Bookings",
                column: "OwnerFirebaseUid");

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_PackageName_BusType_TravelDate",
                table: "Bookings",
                columns: new[] { "PackageName", "BusType", "TravelDate" });

            migrationBuilder.CreateIndex(
                name: "IX_BookingSettings_ConfigKey",
                table: "BookingSettings",
                column: "ConfigKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FeedbackQuestions_QuestionKey",
                table: "FeedbackQuestions",
                column: "QuestionKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FeedbackQuestions_SortOrder",
                table: "FeedbackQuestions",
                column: "SortOrder");

            migrationBuilder.CreateIndex(
                name: "IX_FeedbackResponses_FirebaseDocId",
                table: "FeedbackResponses",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_FeedbackResponses_SubmittedAt",
                table: "FeedbackResponses",
                column: "SubmittedAt");

            migrationBuilder.CreateIndex(
                name: "IX_GymMemberWorkspaces_OwnerFirebaseUid",
                table: "GymMemberWorkspaces",
                column: "OwnerFirebaseUid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GymMemberWorkspaces_OwnerUserId",
                table: "GymMemberWorkspaces",
                column: "OwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_MediaFiles_OwnerFirebaseUid",
                table: "MediaFiles",
                column: "OwnerFirebaseUid");

            migrationBuilder.CreateIndex(
                name: "IX_NotificationLogs_BookingCode",
                table: "NotificationLogs",
                column: "BookingCode");

            migrationBuilder.CreateIndex(
                name: "IX_NotificationLogs_FirebaseDocId",
                table: "NotificationLogs",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_FirebaseDocId",
                table: "Orders",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Products_FirebaseDocId",
                table: "Products",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SeatHolds_ExpiresAt",
                table: "SeatHolds",
                column: "ExpiresAt");

            migrationBuilder.CreateIndex(
                name: "IX_SeatHolds_SessionId",
                table: "SeatHolds",
                column: "SessionId");

            migrationBuilder.CreateIndex(
                name: "IX_SupportChats_FirebaseDocId",
                table: "SupportChats",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_SupportChats_OwnerFirebaseUid",
                table: "SupportChats",
                column: "OwnerFirebaseUid");

            migrationBuilder.CreateIndex(
                name: "IX_SupportChats_OwnerUserId",
                table: "SupportChats",
                column: "OwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_UserPreferences_UserId",
                table: "UserPreferences",
                column: "UserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserProjects_FirebaseDocId",
                table: "UserProjects",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_UserProjects_OwnerFirebaseUid",
                table: "UserProjects",
                column: "OwnerFirebaseUid");

            migrationBuilder.CreateIndex(
                name: "IX_UserProjects_OwnerUserId",
                table: "UserProjects",
                column: "OwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_FirebaseUid",
                table: "Users",
                column: "FirebaseUid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteMenus_FirebaseDocId",
                table: "WebsiteMenus",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteMenus_OwnerFirebaseUid_SortOrder",
                table: "WebsiteMenus",
                columns: new[] { "OwnerFirebaseUid", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteMenus_WebsiteId",
                table: "WebsiteMenus",
                column: "WebsiteId");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteSections_FirebaseDocId",
                table: "WebsiteSections",
                column: "FirebaseDocId",
                unique: true,
                filter: "[FirebaseDocId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteSections_OwnerFirebaseUid_SortOrder",
                table: "WebsiteSections",
                columns: new[] { "OwnerFirebaseUid", "SortOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteSections_WebsiteId",
                table: "WebsiteSections",
                column: "WebsiteId");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteSettings_ScopeKey",
                table: "WebsiteSettings",
                column: "ScopeKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteSettings_WebsiteId",
                table: "WebsiteSettings",
                column: "WebsiteId");

            migrationBuilder.AddForeignKey(
                name: "FK_WebsiteProjectRequests_Users_OwnerUserId",
                table: "WebsiteProjectRequests",
                column: "OwnerUserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Websites_Users_OwnerUserId",
                table: "Websites",
                column: "OwnerUserId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_WebsiteProjectRequests_Users_OwnerUserId",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropForeignKey(
                name: "FK_Websites_Users_OwnerUserId",
                table: "Websites");

            migrationBuilder.DropTable(
                name: "AccessControlLogs");

            migrationBuilder.DropTable(
                name: "AgentConfigs");

            migrationBuilder.DropTable(
                name: "Bookings");

            migrationBuilder.DropTable(
                name: "BookingSettings");

            migrationBuilder.DropTable(
                name: "FeedbackQuestions");

            migrationBuilder.DropTable(
                name: "FeedbackResponses");

            migrationBuilder.DropTable(
                name: "GymMemberWorkspaces");

            migrationBuilder.DropTable(
                name: "MediaFiles");

            migrationBuilder.DropTable(
                name: "NotificationLogs");

            migrationBuilder.DropTable(
                name: "Orders");

            migrationBuilder.DropTable(
                name: "Products");

            migrationBuilder.DropTable(
                name: "SeatHolds");

            migrationBuilder.DropTable(
                name: "SupportChats");

            migrationBuilder.DropTable(
                name: "UserPreferences");

            migrationBuilder.DropTable(
                name: "UserProjects");

            migrationBuilder.DropTable(
                name: "WebsiteMenus");

            migrationBuilder.DropTable(
                name: "WebsiteSections");

            migrationBuilder.DropTable(
                name: "WebsiteSettings");

            migrationBuilder.DropTable(
                name: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Websites_FirebaseDocId",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_Websites_NormalizedDomain",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_Websites_NormalizedSubdomain",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_Websites_OwnerFirebaseUid",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_Websites_OwnerUserId",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_WebsiteProjectRequests_FirebaseDocId",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropIndex(
                name: "IX_WebsiteProjectRequests_OwnerFirebaseUid",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropIndex(
                name: "IX_WebsiteProjectRequests_OwnerUserId",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropIndex(
                name: "IX_WebsiteProjectRequests_Status",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropColumn(
                name: "DomainStatus",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "FirebaseDocId",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "NormalizedDomain",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "NormalizedSubdomain",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "OwnerFirebaseUid",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "SiteType",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "Subdomain",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "FirebaseDocId",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropColumn(
                name: "OwnerFirebaseUid",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropColumn(
                name: "Title",
                table: "WebsiteProjectRequests");
        }
    }
}
