using System;
using System.Threading.Tasks;
using BookPublishingSystem.Domain.Constants;
using BookPublishingSystem.Domain.Entities;
using BookPublishingSystem.Domain.Enums;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Persistence.Seeders
{
    public static class RoleAndUserSeeder
    {
        public static async Task SeedRolesAndAdminAsync(
            RoleManager<ApplicationRole> roleManager,
            UserManager<ApplicationUser> userManager)
        {
            foreach (var roleName in Enum.GetNames(typeof(SystemRole)))
            {
                if (!await roleManager.RoleExistsAsync(roleName))
                {
                    await roleManager.CreateAsync(new ApplicationRole { Name = roleName });
                }
            }
        }

        public static async Task SeedFreeStarterPlanAsync(ApplicationDbContext dbContext)
        {
            if (dbContext == null) return;

            const string ensurePlanBooksSql = @"
                IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PlanBooks')
                BEGIN
                    CREATE TABLE PlanBooks (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        PlanId UNIQUEIDENTIFIER NOT NULL,
                        BookId UNIQUEIDENTIFIER NOT NULL,
                        IsRoyaltyBook BIT NOT NULL DEFAULT 0
                    );
                    CREATE INDEX IX_PlanBooks_PlanId ON PlanBooks(PlanId);
                END";

            await dbContext.Database.ExecuteSqlRawAsync(ensurePlanBooksSql);

            var exists = await dbContext.Plans
                .AnyAsync(p => p.Id == StaticPlanDefaults.FreeStarterPlanId);

            if (exists) return;

            var freePlan = new Plan
            {
                Id = StaticPlanDefaults.FreeStarterPlanId,
                PlanName = StaticPlanDefaults.FreePlanName,
                Description = "Complimentary starter plan with selected free books.",
                PriceIncludingTax = StaticPlanDefaults.FreePlanPrice,
                TaxPercentage = 0m,
                BillingPeriod = "Yearly",
                ValidityInDays = StaticPlanDefaults.FreePlanValidityDays,
                TargetUser = "Reader",
                BasicBookLimit = 0,
                RoyaltyBookLimit = 0,
                MaxBookLimit = 0,
                IsActive = true,
                IsAutoAssignedDefault = true
            };

            dbContext.Plans.Add(freePlan);
            await dbContext.SaveChangesAsync();
        }
    }
}