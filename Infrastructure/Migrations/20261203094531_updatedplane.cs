using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class updatedplane : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsAutoAssignedDefault",
                table: "Plans",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "PlanBooks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PlanId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    BookId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    IsRoyaltyBook = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PlanBooks", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "Plans",
                columns: new[] { "Id", "BasicBookLimit", "BillingPeriod", "CreatedAt", "Description", "IsActive", "IsAutoAssignedDefault", "MaxBookLimit", "PlanName", "PriceIncludingTax", "RoyaltyBookLimit", "TargetUser", "TaxPercentage", "ValidityInDays" },
                values: new object[] { new Guid("11111111-1111-1111-1111-111111111101"), 0, "Yearly", new DateTime(2026, 12, 3, 9, 45, 30, 385, DateTimeKind.Utc).AddTicks(1024), "Complimentary starter plan with selected free books.", true, true, 0, "Free Starter Plan", 0m, 0, "Reader", 0m, 365 });

            migrationBuilder.CreateIndex(
                name: "IX_PlanBooks_PlanId",
                table: "PlanBooks",
                column: "PlanId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PlanBooks");

            migrationBuilder.DeleteData(
                table: "Plans",
                keyColumn: "Id",
                keyValue: new Guid("11111111-1111-1111-1111-111111111101"));

            migrationBuilder.DropColumn(
                name: "IsAutoAssignedDefault",
                table: "Plans");
        }
    }
}
