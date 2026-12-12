using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dysi.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddNativeGoogleOAuthAndJwtUsers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Users_FirebaseUid",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_GymMemberWorkspaces_OwnerFirebaseUid",
                table: "GymMemberWorkspaces");

            migrationBuilder.DropIndex(
                name: "IX_GymMemberWorkspaces_OwnerUserId",
                table: "GymMemberWorkspaces");

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "WebsiteSettings",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "WebsiteSections",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "WebsiteMenus",
                type: "int",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "FirebaseUid",
                table: "Users",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128);

            migrationBuilder.AddColumn<bool>(
                name: "EmailVerified",
                table: "Users",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "GoogleSubjectId",
                table: "Users",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "OwnerFirebaseUid",
                table: "UserProjects",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128);

            migrationBuilder.AlterColumn<string>(
                name: "OwnerFirebaseUid",
                table: "SupportChats",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "MediaFiles",
                type: "int",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "OwnerFirebaseUid",
                table: "GymMemberWorkspaces",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128);

            migrationBuilder.AddColumn<int>(
                name: "OwnerUserId",
                table: "Bookings",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "UserRefreshTokens",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<int>(type: "int", nullable: false),
                    TokenHash = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RevokedAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserRefreshTokens", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UserRefreshTokens_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Users_FirebaseUid",
                table: "Users",
                column: "FirebaseUid",
                unique: true,
                filter: "[FirebaseUid] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Users_GoogleSubjectId",
                table: "Users",
                column: "GoogleSubjectId",
                unique: true,
                filter: "[GoogleSubjectId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_GymMemberWorkspaces_OwnerFirebaseUid",
                table: "GymMemberWorkspaces",
                column: "OwnerFirebaseUid",
                unique: true,
                filter: "[OwnerFirebaseUid] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_GymMemberWorkspaces_OwnerUserId",
                table: "GymMemberWorkspaces",
                column: "OwnerUserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserRefreshTokens_TokenHash",
                table: "UserRefreshTokens",
                column: "TokenHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserRefreshTokens_UserId",
                table: "UserRefreshTokens",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "UserRefreshTokens");

            migrationBuilder.DropIndex(
                name: "IX_Users_FirebaseUid",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_Users_GoogleSubjectId",
                table: "Users");

            migrationBuilder.DropIndex(
                name: "IX_GymMemberWorkspaces_OwnerFirebaseUid",
                table: "GymMemberWorkspaces");

            migrationBuilder.DropIndex(
                name: "IX_GymMemberWorkspaces_OwnerUserId",
                table: "GymMemberWorkspaces");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "WebsiteSettings");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "WebsiteSections");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "WebsiteMenus");

            migrationBuilder.DropColumn(
                name: "EmailVerified",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "GoogleSubjectId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "MediaFiles");

            migrationBuilder.DropColumn(
                name: "OwnerUserId",
                table: "Bookings");

            migrationBuilder.AlterColumn<string>(
                name: "FirebaseUid",
                table: "Users",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "OwnerFirebaseUid",
                table: "UserProjects",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "OwnerFirebaseUid",
                table: "SupportChats",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "OwnerFirebaseUid",
                table: "GymMemberWorkspaces",
                type: "nvarchar(128)",
                maxLength: 128,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "nvarchar(128)",
                oldMaxLength: 128,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Users_FirebaseUid",
                table: "Users",
                column: "FirebaseUid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GymMemberWorkspaces_OwnerFirebaseUid",
                table: "GymMemberWorkspaces",
                column: "OwnerFirebaseUid",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GymMemberWorkspaces_OwnerUserId",
                table: "GymMemberWorkspaces",
                column: "OwnerUserId");
        }
    }
}
