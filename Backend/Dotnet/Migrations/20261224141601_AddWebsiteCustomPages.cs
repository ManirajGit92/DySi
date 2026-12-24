using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddWebsiteCustomPages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "WebsiteCustomPages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    WebsiteId = table.Column<int>(type: "int", nullable: true),
                    OwnerUserId = table.Column<int>(type: "int", nullable: true),
                    OwnerFirebaseUid = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    ScopeKey = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    RouteSlug = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    HtmlContent = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CssContent = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    JsContent = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    IsPublished = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebsiteCustomPages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebsiteCustomPages_Websites_WebsiteId",
                        column: x => x.WebsiteId,
                        principalTable: "Websites",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteCustomPages_OwnerUserId",
                table: "WebsiteCustomPages",
                column: "OwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteCustomPages_ScopeKey_RouteSlug",
                table: "WebsiteCustomPages",
                columns: new[] { "ScopeKey", "RouteSlug" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteCustomPages_WebsiteId",
                table: "WebsiteCustomPages",
                column: "WebsiteId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WebsiteCustomPages");
        }
    }
}
