using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddTemplateIdAndPlanToProjectRequest : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SelectedPlan",
                table: "WebsiteProjectRequests",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SelectedTemplateId",
                table: "WebsiteProjectRequests",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SelectedPlan",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropColumn(
                name: "SelectedTemplateId",
                table: "WebsiteProjectRequests");
        }
    }
}
