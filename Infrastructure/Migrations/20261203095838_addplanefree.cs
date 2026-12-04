using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class addplanefree : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Plans",
                keyColumn: "Id",
                keyValue: new Guid("11111111-1111-1111-1111-111111111101"));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Plans",
                columns: new[] { "Id", "BasicBookLimit", "BillingPeriod", "CreatedAt", "Description", "IsActive", "IsAutoAssignedDefault", "MaxBookLimit", "PlanName", "PriceIncludingTax", "RoyaltyBookLimit", "TargetUser", "TaxPercentage", "ValidityInDays" },
                values: new object[] { new Guid("11111111-1111-1111-1111-111111111101"), 0, "Yearly", new DateTime(2026, 12, 3, 9, 51, 14, 969, DateTimeKind.Utc).AddTicks(3569), "Complimentary starter plan with selected free books.", true, true, 0, "Free Starter Plan", 0m, 0, "Reader", 0m, 365 });
        }
    }
}
