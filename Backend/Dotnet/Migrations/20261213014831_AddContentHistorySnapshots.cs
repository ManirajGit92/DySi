using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddContentHistorySnapshots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ContentHistorySnapshots",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OwnerUserId = table.Column<int>(type: "int", nullable: true),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    ScopeKey = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Label = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    SourceType = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TemplateName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    SectionsJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    MenusJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ThemeSettingsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    HeaderSettingsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    FooterSettingsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    AgentConfigJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentHistorySnapshots", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ContentHistorySnapshots_ScopeKey_CreatedAt",
                table: "ContentHistorySnapshots",
                columns: new[] { "ScopeKey", "CreatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ContentHistorySnapshots");
        }
    }
}
