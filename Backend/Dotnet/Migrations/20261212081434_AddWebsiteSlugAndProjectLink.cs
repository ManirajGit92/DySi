using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddWebsiteSlugAndProjectLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ProjectRequestId",
                table: "Websites",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "WebsiteSlug",
                table: "Websites",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Websites_ProjectRequestId",
                table: "Websites",
                column: "ProjectRequestId",
                unique: true,
                filter: "[ProjectRequestId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Websites_WebsiteSlug",
                table: "Websites",
                column: "WebsiteSlug",
                unique: true,
                filter: "[WebsiteSlug] IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Websites_WebsiteProjectRequests_ProjectRequestId",
                table: "Websites",
                column: "ProjectRequestId",
                principalTable: "WebsiteProjectRequests",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Websites_WebsiteProjectRequests_ProjectRequestId",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_Websites_ProjectRequestId",
                table: "Websites");

            migrationBuilder.DropIndex(
                name: "IX_Websites_WebsiteSlug",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "ProjectRequestId",
                table: "Websites");

            migrationBuilder.DropColumn(
                name: "WebsiteSlug",
                table: "Websites");
        }
    }
}
