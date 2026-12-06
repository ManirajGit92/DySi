using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddProjectRequestAdminFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AssignedTo",
                table: "WebsiteProjectRequests",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "WebsiteProjectRequests",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "WebsiteProjectComments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProjectRequestId = table.Column<int>(type: "int", nullable: false),
                    AuthorName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    AuthorEmail = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    CommentText = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WebsiteProjectComments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WebsiteProjectComments_WebsiteProjectRequests_ProjectRequestId",
                        column: x => x.ProjectRequestId,
                        principalTable: "WebsiteProjectRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WebsiteProjectComments_ProjectRequestId",
                table: "WebsiteProjectComments",
                column: "ProjectRequestId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "WebsiteProjectComments");

            migrationBuilder.DropColumn(
                name: "AssignedTo",
                table: "WebsiteProjectRequests");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "WebsiteProjectRequests");
        }
    }
}
