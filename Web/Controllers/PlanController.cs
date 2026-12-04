using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Application.DTOs;
using BookPublishingSystem.Domain.Constants;
using BookPublishingSystem.Domain.Entities;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Web.Controllers
{
    [ApiController]
    [Route("api/plan")]
    public class PlanController : ControllerBase
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly IRoyaltyDistributionService _royaltyService;

        public PlanController(ApplicationDbContext dbContext, IRoyaltyDistributionService royaltyService)
        {
            _dbContext = dbContext;
            _royaltyService = royaltyService;
        }

        private async Task EnsurePlanSnapshotTableAsync()
        {
            const string sql = @"
                IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchasedPlanSnapshots')
                BEGIN
                    CREATE TABLE PurchasedPlanSnapshots (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        TransactionId NVARCHAR(150) NOT NULL,
                        UserId NVARCHAR(450) NOT NULL,
                        PlanName NVARCHAR(250) NOT NULL,
                        BookId UNIQUEIDENTIFIER NOT NULL,
                        IsRoyaltyBook BIT NOT NULL DEFAULT 0,
                        LockedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                    );
                    CREATE INDEX IX_PurchasedPlanSnapshots_TxnId ON PurchasedPlanSnapshots(TransactionId);
                END";
            await _dbContext.Database.ExecuteSqlRawAsync(sql);

            const string metaSql = @"
                IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchasedBookMetadataSnapshots')
                BEGIN
                    CREATE TABLE PurchasedBookMetadataSnapshots (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        TransactionId NVARCHAR(150) NOT NULL,
                        BookId UNIQUEIDENTIFIER NOT NULL,
                        ItemName NVARCHAR(300) NOT NULL,
                        AuthorName NVARCHAR(200) NOT NULL,
                        CoverImage NVARCHAR(500) NOT NULL,
                        CategoryCode NVARCHAR(100) NOT NULL,
                        NoOfPages INT NOT NULL DEFAULT 0,
                        PriceAtPurchase DECIMAL(18,2) NOT NULL DEFAULT 0,
                        LockedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                    );
                END";
            await _dbContext.Database.ExecuteSqlRawAsync(metaSql);

            const string planBooksSql = @"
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
            await _dbContext.Database.ExecuteSqlRawAsync(planBooksSql);
        }

        private static void CollectGuidsFromObject(object? source, List<Guid> target)
        {
            if (source == null) return;

            if (source is Guid g && g != Guid.Empty)
            {
                target.Add(g);
                return;
            }

            if (source is string s)
            {
                if (Guid.TryParse(s.Trim(), out var parsed) && parsed != Guid.Empty)
                {
                    target.Add(parsed);
                }
                return;
            }

            if (source is JsonElement je)
            {
                if (je.ValueKind == JsonValueKind.Array)
                {
                    foreach (var elem in je.EnumerateArray())
                    {
                        if (elem.ValueKind == JsonValueKind.String && Guid.TryParse(elem.GetString()?.Trim(), out var p) && p != Guid.Empty)
                        {
                            target.Add(p);
                        }
                        else if (elem.ValueKind == JsonValueKind.Object)
                        {
                            foreach (var propName in new[] { "id", "Id", "bookId", "BookId" })
                            {
                                if (elem.TryGetProperty(propName, out var idProp) &&
                                    idProp.ValueKind == JsonValueKind.String &&
                                    Guid.TryParse(idProp.GetString()?.Trim(), out var objGuid) &&
                                    objGuid != Guid.Empty)
                                {
                                    target.Add(objGuid);
                                    break;
                                }
                            }
                        }
                    }
                }
                return;
            }

            if (source is System.Collections.IEnumerable enumerable)
            {
                foreach (var item in enumerable)
                {
                    if (item == null) continue;
                    if (item is Guid itemGuid && itemGuid != Guid.Empty)
                    {
                        target.Add(itemGuid);
                    }
                    else if (Guid.TryParse(item.ToString()?.Trim(), out var parsedItem) && parsedItem != Guid.Empty)
                    {
                        target.Add(parsedItem);
                    }
                }
            }
        }

        private static List<Guid> ExtractDtoBookIds(CreatePlanDto dto)
        {
            var ids = new List<Guid>();
            if (dto.BookIds != null)
            {
                ids.AddRange(dto.BookIds.Where(id => id != Guid.Empty));
            }

            var candidateNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "BookIds", "SelectedBookIds", "PlanBookIds", "IncludedBookIds"
            };

            var props = dto.GetType().GetProperties()
                .Where(p => candidateNames.Contains(p.Name));

            foreach (var prop in props)
            {
                CollectGuidsFromObject(prop.GetValue(dto), ids);
            }

            return ids.Distinct().ToList();
        }

        private static bool ExtractDtoAutoAssign(CreatePlanDto dto)
        {
            if (dto.IsAutoAssignedDefault) return true;

            var prop = dto.GetType().GetProperties()
                .FirstOrDefault(p =>
                    string.Equals(p.Name, "IsAutoAssignedDefault", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(p.Name, "AutoAssignOnLogin", StringComparison.OrdinalIgnoreCase));

            if (prop?.GetValue(dto) is bool b) return b;
            return false;
        }

        private static int ResolveValidityDays(string? billingPeriod, int dtoValidityDays)
        {
            string periodTrim = (billingPeriod ?? "Monthly").Trim();
            if (periodTrim.Equals("Monthly", StringComparison.OrdinalIgnoreCase)) return 30;
            if (periodTrim.Equals("Yearly", StringComparison.OrdinalIgnoreCase) || periodTrim.Equals("1 Year", StringComparison.OrdinalIgnoreCase)) return 365;
            if (periodTrim.Equals("2 Years", StringComparison.OrdinalIgnoreCase)) return 730;
            if (periodTrim.Equals("3 Years", StringComparison.OrdinalIgnoreCase)) return 1095;
            if (periodTrim.Equals("5 Years", StringComparison.OrdinalIgnoreCase)) return 1825;
            return dtoValidityDays > 0 ? dtoValidityDays : 30;
        }

        private static bool IsPlanAutoAssignEnabled(Plan plan)
        {
            if (plan.Id == StaticPlanDefaults.FreeStarterPlanId && plan.PriceIncludingTax <= 0)
                return true;

            return plan.IsAutoAssignedDefault && plan.PriceIncludingTax <= 0;
        }

        private static bool IsFreePlanRecord(Plan? matchedPlan, decimal amountPaid, string planName)
        {
            if (amountPaid <= 0m) return true;
            if (matchedPlan != null && matchedPlan.PriceIncludingTax <= 0m) return true;
            if (!string.IsNullOrWhiteSpace(planName) && planName.Contains("free", StringComparison.OrdinalIgnoreCase))
                return true;
            return false;
        }

        private async Task PersistPlanBooksAsync(Guid planId, List<Guid> selectedBookIds, HashSet<Guid> royaltySet)
        {
            var cleanIds = (selectedBookIds ?? new List<Guid>())
                .Where(id => id != Guid.Empty)
                .Distinct()
                .ToList();

            var existingPlanBooks = await _dbContext.PlanBooks
                .Where(pb => pb.PlanId == planId)
                .ToListAsync();

            if (existingPlanBooks.Any())
            {
                _dbContext.PlanBooks.RemoveRange(existingPlanBooks);
            }

            foreach (var bId in cleanIds)
            {
                _dbContext.PlanBooks.Add(new PlanBook
                {
                    Id = Guid.NewGuid(),
                    PlanId = planId,
                    BookId = bId,
                    IsRoyaltyBook = royaltySet.Contains(bId)
                });
            }

            await _dbContext.SaveChangesAsync();
            _dbContext.ChangeTracker.Clear();

            try
            {
                await _dbContext.Database.ExecuteSqlRawAsync(
                    "IF OBJECT_ID('dbo.PlanSelectedBooks', 'U') IS NOT NULL DELETE FROM dbo.PlanSelectedBooks WHERE PlanId = {0}",
                    planId);

                foreach (var bId in cleanIds)
                {
                    bool isRoy = royaltySet.Contains(bId);
                    await _dbContext.Database.ExecuteSqlRawAsync(
                        @"IF OBJECT_ID('dbo.PlanSelectedBooks', 'U') IS NOT NULL
                          INSERT INTO dbo.PlanSelectedBooks (Id, PlanId, BookId, IsRoyaltyBook) VALUES ({0}, {1}, {2}, {3})",
                        Guid.NewGuid(), planId, bId, isRoy ? 1 : 0);
                }
            }
            catch
            {
                // PlanBooks is already saved; ignore schema variation on PlanSelectedBooks
            }
        }

        public async Task AssignStaticFreePlanOnAuthAsync(ApplicationUser appUser)
        {
            if (appUser == null || string.IsNullOrWhiteSpace(appUser.Id)) return;

            await EnsurePlanSnapshotTableAsync();

            var hasActiveSub = await _dbContext.UserSubscriptions
                .AnyAsync(s => s.UserId == appUser.Id && s.Status == "Active" && s.ExpiryDate >= DateTime.UtcNow);

            if (hasActiveSub) return;

            var plans = await _dbContext.Plans
                .Where(p => p.IsActive && p.PriceIncludingTax <= 0)
                .OrderByDescending(p => p.Id == StaticPlanDefaults.FreeStarterPlanId)
                .ToListAsync();

            var freePlan = plans.FirstOrDefault(IsPlanAutoAssignEnabled)
                           ?? plans.FirstOrDefault(p => p.Id == StaticPlanDefaults.FreeStarterPlanId);

            if (freePlan == null) return;

            DateTime nowUtc = DateTime.UtcNow;
            int validityDays = freePlan.ValidityInDays > 0 ? freePlan.ValidityInDays : StaticPlanDefaults.FreePlanValidityDays;
            DateTime expiryUtc = nowUtc.AddDays(validityDays);
            string txnId = $"FREE-AUTO-{nowUtc:yyyyMMddHHmmss}";

            var sub = new UserSubscription
            {
                Id = Guid.NewGuid(),
                UserId = appUser.Id,
                PlanId = freePlan.Id,
                AmountPaid = 0m,
                TaxAmount = 0m,
                StartDate = nowUtc,
                ExpiryDate = expiryUtc,
                Status = "Active",
                TransactionId = txnId,
                CreatedAt = nowUtc
            };

            _dbContext.UserSubscriptions.Add(sub);
            await _dbContext.SaveChangesAsync();
            _dbContext.ChangeTracker.Clear();
        }

        [HttpGet("get-all")]
        public async Task<IActionResult> GetAllPlans()
        {
            try
            {
                await EnsurePlanSnapshotTableAsync();

                var plans = await _dbContext.Plans
                    .AsNoTracking()
                    .Include(p => p.Features)
                    .OrderBy(p => p.PriceIncludingTax)
                    .ToListAsync();

                var royaltyBookIds = await _dbContext.VendorRoyaltyRules
                    .AsNoTracking()
                    .Where(r => r.IsRoyaltyApplicable && (r.LiveStatus == null || r.LiveStatus == "" || r.LiveStatus == "Live" || r.LiveStatus == "Active"))
                    .Select(r => r.BookId)
                    .Distinct()
                    .ToListAsync();

                var royaltySet = new HashSet<Guid>(royaltyBookIds);

                var allBooks = await _dbContext.Books
                    .AsNoTracking()
                    .Include(b => b.AuthorMaster)
                    .OrderByDescending(b => b.CreatedAt)
                    .ToListAsync();

                var booksById = allBooks.ToDictionary(b => b.Id);
                var publishedBooks = allBooks.Where(b => b.IsPublished).ToList();
                var royaltyBooks = publishedBooks.Where(b => royaltySet.Contains(b.Id)).ToList();
                var basicBooks = publishedBooks.Where(b => !royaltySet.Contains(b.Id)).ToList();

                var journalsLookup = await _dbContext.Journals
                    .AsNoTracking()
                    .ToDictionaryAsync(j => j.Id);

                var allPlanBooks = await _dbContext.PlanBooks
                    .AsNoTracking()
                    .ToListAsync();

                var planBooksLookup = allPlanBooks
                    .GroupBy(pb => pb.PlanId)
                    .ToDictionary(g => g.Key, g => g.Select(x => x.BookId).Distinct().ToList());

                try
                {
                    var selectedRows = await _dbContext.Database
                        .SqlQueryRaw<PlanSelectedBookRow>("SELECT PlanId, BookId FROM dbo.PlanSelectedBooks")
                        .ToListAsync();

                    foreach (var grp in selectedRows.GroupBy(r => r.PlanId))
                    {
                        if (!planBooksLookup.TryGetValue(grp.Key, out var existingList) || !existingList.Any())
                        {
                            planBooksLookup[grp.Key] = grp.Select(x => x.BookId).Where(id => id != Guid.Empty).Distinct().ToList();
                        }
                    }
                }
                catch
                {
                    // Ignore if PlanSelectedBooks table has different columns
                }

                var result = plans.Select(p =>
                {
                    planBooksLookup.TryGetValue(p.Id, out var savedBookIds);
                    savedBookIds ??= new List<Guid>();

                    var previewBooks = new List<object>();

                    if (savedBookIds.Any())
                    {
                        foreach (var bId in savedBookIds)
                        {
                            if (booksById.TryGetValue(bId, out var b))
                            {
                                bool isRoy = royaltySet.Contains(b.Id);
                                previewBooks.Add(new
                                {
                                    bookId = b.Id,
                                    itemName = b.ItemName,
                                    authorName = b.AuthorMaster != null ? b.AuthorMaster.AuthorName : "B. Jain Author",
                                    coverImage = b.CoverImagePath ?? "/images/default-cover.png",
                                    price = b.Price,
                                    isRoyalty = isRoy
                                });
                            }
                            else if (journalsLookup.TryGetValue(bId, out var j))
                            {
                                bool isRoy = royaltySet.Contains(j.Id);
                                previewBooks.Add(new
                                {
                                    bookId = j.Id,
                                    itemName = $"[Journal] {j.Name}",
                                    authorName = j.PublisherName ?? "Publisher",
                                    coverImage = j.CoverImagePath ?? "/images/default-cover.png",
                                    price = j.Price,
                                    isRoyalty = isRoy
                                });
                            }
                        }
                    }
                    else
                    {
                        if (p.RoyaltyBookLimit != 0)
                        {
                            var pickedR = p.RoyaltyBookLimit < 0 ? royaltyBooks : royaltyBooks.Take(p.RoyaltyBookLimit);
                            previewBooks.AddRange(pickedR.Select(b => new
                            {
                                bookId = b.Id,
                                itemName = b.ItemName,
                                authorName = b.AuthorMaster != null ? b.AuthorMaster.AuthorName : "B. Jain Author",
                                coverImage = b.CoverImagePath ?? "/images/default-cover.png",
                                price = b.Price,
                                isRoyalty = true
                            }));
                        }

                        if (p.BasicBookLimit != 0)
                        {
                            var pickedB = p.BasicBookLimit < 0 ? basicBooks : basicBooks.Take(p.BasicBookLimit);
                            previewBooks.AddRange(pickedB.Select(b => new
                            {
                                bookId = b.Id,
                                itemName = b.ItemName,
                                authorName = b.AuthorMaster != null ? b.AuthorMaster.AuthorName : "B. Jain Author",
                                coverImage = b.CoverImagePath ?? "/images/default-cover.png",
                                price = b.Price,
                                isRoyalty = false
                            }));
                        }
                    }

                    return new
                    {
                        id = p.Id,
                        planName = p.PlanName,
                        description = p.Description,
                        priceIncludingTax = p.PriceIncludingTax,
                        taxPercentage = p.TaxPercentage,
                        billingPeriod = p.BillingPeriod,
                        validityInDays = p.ValidityInDays,
                        targetUser = p.TargetUser,
                        basicBookLimit = p.BasicBookLimit,
                        royaltyBookLimit = p.RoyaltyBookLimit,
                        maxBookLimit = p.MaxBookLimit,
                        isActive = p.IsActive,
                        isAutoAssignedDefault = IsPlanAutoAssignEnabled(p),
                        bookIds = savedBookIds.Select(x => x.ToString()).ToList(),
                        features = p.Features,
                        includedBooks = previewBooks
                    };
                }).ToList();

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = "Error fetching plans: " + ex.Message });
            }
        }

        [HttpPost("save")]
        public async Task<IActionResult> SavePlan([FromBody] CreatePlanDto dto)
        {
            if (dto == null)
                return BadRequest(new { success = false, message = "Invalid plan payload." });

            if (string.IsNullOrWhiteSpace(dto.PlanName))
                return BadRequest(new { success = false, message = "Plan Name is required." });

            if (!ModelState.IsValid)
            {
                var errors = string.Join("; ", ModelState.Values
                    .SelectMany(v => v.Errors)
                    .Select(e => e.ErrorMessage));
                return BadRequest(new { success = false, message = "Validation Error: " + errors });
            }

            try
            {
                await EnsurePlanSnapshotTableAsync();

                bool isNewPlan = false;
                Plan? plan = null;

                if (dto.Id.HasValue && dto.Id.Value != Guid.Empty)
                {
                    plan = await _dbContext.Plans
                        .Include(p => p.Features)
                        .FirstOrDefaultAsync(p => p.Id == dto.Id.Value);

                    if (plan == null)
                    {
                        return NotFound(new { success = false, message = "Plan to update was not found in database." });
                    }
                }
                else
                {
                    isNewPlan = true;
                    plan = new Plan
                    {
                        Id = Guid.NewGuid(),
                        Features = new List<PlanFeature>()
                    };
                    _dbContext.Plans.Add(plan);
                }

                if (!isNewPlan)
                {
                    var oldFeatures = await _dbContext.PlanFeatures
                        .Where(f => f.PlanId == plan.Id)
                        .ToListAsync();

                    if (oldFeatures.Any())
                    {
                        _dbContext.PlanFeatures.RemoveRange(oldFeatures);
                    }
                }

                string periodTrim = (dto.BillingPeriod ?? "Monthly").Trim();
                int validityDays = ResolveValidityDays(periodTrim, dto.ValidityInDays);

                bool requestedAutoAssign = ExtractDtoAutoAssign(dto);
                bool finalAutoAssign = dto.PriceIncludingTax <= 0 &&
                                       (requestedAutoAssign || plan.Id == StaticPlanDefaults.FreeStarterPlanId);

                plan.PlanName = dto.PlanName.Trim();
                plan.Description = dto.Description?.Trim() ?? string.Empty;
                plan.PriceIncludingTax = dto.PriceIncludingTax;
                plan.TaxPercentage = dto.TaxPercentage;
                plan.BillingPeriod = string.IsNullOrWhiteSpace(periodTrim) ? "Monthly" : periodTrim;
                plan.ValidityInDays = validityDays;
                plan.TargetUser = string.IsNullOrWhiteSpace(dto.TargetUser) ? "Reader" : dto.TargetUser.Trim();
                plan.BasicBookLimit = dto.BasicBookLimit;
                plan.RoyaltyBookLimit = dto.RoyaltyBookLimit;
                plan.MaxBookLimit = dto.BasicBookLimit + dto.RoyaltyBookLimit;
                plan.IsActive = dto.IsActive;
                plan.IsAutoAssignedDefault = finalAutoAssign;

                if (finalAutoAssign)
                {
                    var allOtherPlans = await _dbContext.Plans
                        .Where(p => p.Id != plan.Id)
                        .ToListAsync();

                    foreach (var other in allOtherPlans)
                    {
                        other.IsAutoAssignedDefault = false;
                    }
                }

                if (dto.Features != null && dto.Features.Any())
                {
                    foreach (var f in dto.Features)
                    {
                        if (string.IsNullOrWhiteSpace(f.FeatureName)) continue;

                        _dbContext.PlanFeatures.Add(new PlanFeature
                        {
                            Id = Guid.NewGuid(),
                            PlanId = plan.Id,
                            FeatureName = f.FeatureName.Trim(),
                            Limitation = string.IsNullOrWhiteSpace(f.Limitation) ? "Included" : f.Limitation.Trim(),
                            IsEnabled = f.IsEnabled
                        });
                    }
                }

                await _dbContext.SaveChangesAsync();

                var selectedBookIds = ExtractDtoBookIds(dto);

                var royaltyBookIds = await _dbContext.VendorRoyaltyRules
                    .Where(r => r.IsRoyaltyApplicable && (r.LiveStatus == null || r.LiveStatus == "" || r.LiveStatus == "Live" || r.LiveStatus == "Active"))
                    .Select(r => r.BookId)
                    .Distinct()
                    .ToListAsync();
                var royaltySet = new HashSet<Guid>(royaltyBookIds);

                await PersistPlanBooksAsync(plan.Id, selectedBookIds, royaltySet);

                var dbSavedCount = await _dbContext.PlanBooks.CountAsync(pb => pb.PlanId == plan.Id);

                return Ok(new
                {
                    success = true,
                    message = isNewPlan ? "Subscription Plan Created Successfully!" : "Subscription Plan Updated Successfully!",
                    planId = plan.Id,
                    savedBooksCount = dbSavedCount
                });
            }
            catch (Exception ex)
            {
                string detailedError = ex.InnerException != null
                    ? (ex.InnerException.InnerException != null ? ex.InnerException.InnerException.Message : ex.InnerException.Message)
                    : ex.Message;

                return BadRequest(new { success = false, message = "Save Error: " + detailedError });
            }
        }

        [HttpPost("edit")]
        public async Task<IActionResult> EditPlan([FromBody] JsonElement body)
        {
            if (body.ValueKind != JsonValueKind.Object)
                return BadRequest(new { success = false, message = "Invalid edit plan JSON payload." });

            string? GetStringProp(params string[] names)
            {
                foreach (var name in names)
                {
                    if (body.TryGetProperty(name, out var prop) && prop.ValueKind != JsonValueKind.Null)
                    {
                        if (prop.ValueKind == JsonValueKind.String) return prop.GetString();
                        return prop.ToString();
                    }
                }
                return null;
            }

            decimal GetDecimalProp(decimal fallback, params string[] names)
            {
                var raw = GetStringProp(names);
                return decimal.TryParse(raw, out var val) ? val : fallback;
            }

            int GetIntProp(int fallback, params string[] names)
            {
                var raw = GetStringProp(names);
                return int.TryParse(raw, out var val) ? val : fallback;
            }

            bool GetBoolProp(bool fallback, params string[] names)
            {
                foreach (var name in names)
                {
                    if (body.TryGetProperty(name, out var prop))
                    {
                        if (prop.ValueKind == JsonValueKind.True) return true;
                        if (prop.ValueKind == JsonValueKind.False) return false;
                        if (prop.ValueKind == JsonValueKind.String && bool.TryParse(prop.GetString(), out var b)) return b;
                    }
                }
                return fallback;
            }

            var idStr = GetStringProp("id", "Id", "planId", "PlanId");
            if (!Guid.TryParse(idStr, out var planId) || planId == Guid.Empty)
                return BadRequest(new { success = false, message = "Valid Plan Id is required to edit a plan." });

            var planName = (GetStringProp("planName", "PlanName") ?? "").Trim();
            if (string.IsNullOrWhiteSpace(planName))
                return BadRequest(new { success = false, message = "Plan Name is required." });

            try
            {
                await EnsurePlanSnapshotTableAsync();

                var plan = await _dbContext.Plans
                    .Include(p => p.Features)
                    .FirstOrDefaultAsync(p => p.Id == planId);

                if (plan == null)
                    return NotFound(new { success = false, message = "Plan not found in database." });

                var description = (GetStringProp("description", "Description") ?? "").Trim();
                var priceIncludingTax = GetDecimalProp(plan.PriceIncludingTax, "priceIncludingTax", "PriceIncludingTax", "price", "Price");
                var taxPercentage = GetDecimalProp(plan.TaxPercentage, "taxPercentage", "TaxPercentage");
                var billingPeriod = (GetStringProp("billingPeriod", "BillingPeriod") ?? plan.BillingPeriod ?? "Monthly").Trim();
                var dtoValidity = GetIntProp(plan.ValidityInDays, "validityInDays", "ValidityInDays");
                var validityDays = ResolveValidityDays(billingPeriod, dtoValidity);
                var targetUser = (GetStringProp("targetUser", "TargetUser") ?? plan.TargetUser ?? "Reader").Trim();
                var basicBookLimit = GetIntProp(plan.BasicBookLimit, "basicBookLimit", "BasicBookLimit");
                var royaltyBookLimit = GetIntProp(plan.RoyaltyBookLimit, "royaltyBookLimit", "RoyaltyBookLimit");
                var isActive = GetBoolProp(plan.IsActive, "isActive", "IsActive");
                var requestedAutoAssign = GetBoolProp(false, "isAutoAssignedDefault", "IsAutoAssignedDefault", "autoAssignOnLogin", "AutoAssignOnLogin");
                var finalAutoAssign = priceIncludingTax <= 0 && (requestedAutoAssign || plan.Id == StaticPlanDefaults.FreeStarterPlanId);

                plan.PlanName = planName;
                plan.Description = description;
                plan.PriceIncludingTax = priceIncludingTax;
                plan.TaxPercentage = taxPercentage;
                plan.BillingPeriod = string.IsNullOrWhiteSpace(billingPeriod) ? "Monthly" : billingPeriod;
                plan.ValidityInDays = validityDays;
                plan.TargetUser = string.IsNullOrWhiteSpace(targetUser) ? "Reader" : targetUser;
                plan.BasicBookLimit = basicBookLimit;
                plan.RoyaltyBookLimit = royaltyBookLimit;
                plan.MaxBookLimit = basicBookLimit + royaltyBookLimit;
                plan.IsActive = isActive;
                plan.IsAutoAssignedDefault = finalAutoAssign;

                if (finalAutoAssign)
                {
                    var allOtherPlans = await _dbContext.Plans.Where(p => p.Id != plan.Id).ToListAsync();
                    foreach (var other in allOtherPlans)
                        other.IsAutoAssignedDefault = false;
                }

                var oldFeatures = await _dbContext.PlanFeatures.Where(f => f.PlanId == plan.Id).ToListAsync();
                if (oldFeatures.Any())
                    _dbContext.PlanFeatures.RemoveRange(oldFeatures);

                foreach (var featPropName in new[] { "features", "Features" })
                {
                    if (body.TryGetProperty(featPropName, out var featArr) && featArr.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var fElem in featArr.EnumerateArray())
                        {
                            if (fElem.ValueKind != JsonValueKind.Object) continue;
                            var fName = fElem.TryGetProperty("featureName", out var fn1) && fn1.ValueKind == JsonValueKind.String
                                ? fn1.GetString()
                                : (fElem.TryGetProperty("FeatureName", out var fn2) && fn2.ValueKind == JsonValueKind.String ? fn2.GetString() : null);

                            if (string.IsNullOrWhiteSpace(fName)) continue;

                            var lim = fElem.TryGetProperty("limitation", out var l1) && l1.ValueKind == JsonValueKind.String
                                ? l1.GetString()
                                : (fElem.TryGetProperty("Limitation", out var l2) && l2.ValueKind == JsonValueKind.String ? l2.GetString() : "Included");

                            bool enabled = true;
                            if (fElem.TryGetProperty("isEnabled", out var e1) && (e1.ValueKind == JsonValueKind.True || e1.ValueKind == JsonValueKind.False))
                                enabled = e1.GetBoolean();
                            else if (fElem.TryGetProperty("IsEnabled", out var e2) && (e2.ValueKind == JsonValueKind.True || e2.ValueKind == JsonValueKind.False))
                                enabled = e2.GetBoolean();

                            _dbContext.PlanFeatures.Add(new PlanFeature
                            {
                                Id = Guid.NewGuid(),
                                PlanId = plan.Id,
                                FeatureName = fName.Trim(),
                                Limitation = string.IsNullOrWhiteSpace(lim) ? "Included" : lim.Trim(),
                                IsEnabled = enabled
                            });
                        }
                        break;
                    }
                }

                await _dbContext.SaveChangesAsync();

                var extractedBookIds = new List<Guid>();
                foreach (var arrPropName in new[] { "bookIds", "BookIds", "selectedBookIds", "SelectedBookIds", "planBooks", "PlanBooks", "includedBooks", "IncludedBooks" })
                {
                    if (body.TryGetProperty(arrPropName, out var arrVal))
                    {
                        CollectGuidsFromObject(arrVal, extractedBookIds);
                    }
                }
                var finalBookIds = extractedBookIds.Where(g => g != Guid.Empty).Distinct().ToList();

                var royaltyBookIds = await _dbContext.VendorRoyaltyRules
                    .Where(r => r.IsRoyaltyApplicable && (r.LiveStatus == null || r.LiveStatus == "" || r.LiveStatus == "Live" || r.LiveStatus == "Active"))
                    .Select(r => r.BookId)
                    .Distinct()
                    .ToListAsync();
                var royaltySet = new HashSet<Guid>(royaltyBookIds);

                await PersistPlanBooksAsync(plan.Id, finalBookIds, royaltySet);

                var dbSavedCount = await _dbContext.PlanBooks.CountAsync(pb => pb.PlanId == plan.Id);

                return Ok(new
                {
                    success = true,
                    message = "Subscription Plan Updated Successfully!",
                    planId = plan.Id,
                    sentBookIdsCount = finalBookIds.Count,
                    savedBooksCount = dbSavedCount
                });
            }
            catch (Exception ex)
            {
                string detailedError = ex.InnerException != null
                    ? (ex.InnerException.InnerException != null ? ex.InnerException.InnerException.Message : ex.InnerException.Message)
                    : ex.Message;

                return BadRequest(new { success = false, message = "Edit Error: " + detailedError });
            }
        }

        [HttpDelete("delete/{id}")]
        public async Task<IActionResult> DeletePlan(Guid id)
        {
            try
            {
                if (id == StaticPlanDefaults.FreeStarterPlanId)
                {
                    return BadRequest(new { success = false, message = "Static Free Starter Plan cannot be deleted. You can edit its books or toggle Active status." });
                }

                var plan = await _dbContext.Plans.FindAsync(id);
                if (plan == null) return NotFound(new { success = false, message = "Plan not found." });

                var planBooks = await _dbContext.PlanBooks.Where(pb => pb.PlanId == id).ToListAsync();
                if (planBooks.Any())
                {
                    _dbContext.PlanBooks.RemoveRange(planBooks);
                }

                try
                {
                    await _dbContext.Database.ExecuteSqlRawAsync(
                        "IF OBJECT_ID('dbo.PlanSelectedBooks', 'U') IS NOT NULL DELETE FROM dbo.PlanSelectedBooks WHERE PlanId = {0}",
                        id);
                }
                catch { }

                _dbContext.Plans.Remove(plan);
                await _dbContext.SaveChangesAsync();
                _dbContext.ChangeTracker.Clear();

                return Ok(new { success = true, message = "Plan deleted successfully." });
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = "Delete Error: " + ex.Message });
            }
        }

        [HttpPost("subscribe-direct")]
        public async Task<IActionResult> SubscribePlanDirect([FromBody] DirectPlanPurchaseDto dto)
        {
            try
            {
                if (dto == null || dto.PlanId == Guid.Empty)
                    return BadRequest(new { success = false, message = "Valid PlanId is required." });

                var plan = await _dbContext.Plans
                    .FirstOrDefaultAsync(p => p.Id == dto.PlanId && p.IsActive);

                if (plan == null)
                    return NotFound(new { success = false, message = "Subscription Plan not found or inactive." });

                await EnsurePlanSnapshotTableAsync();

                var planSelectedIds = await _dbContext.PlanBooks
                    .Where(pb => pb.PlanId == plan.Id)
                    .Select(pb => pb.BookId)
                    .Distinct()
                    .ToListAsync();

                var royaltyBookIds = await _dbContext.VendorRoyaltyRules
                    .Where(r => r.IsRoyaltyApplicable && (r.LiveStatus == null || r.LiveStatus == "" || r.LiveStatus == "Live" || r.LiveStatus == "Active"))
                    .Select(r => r.BookId)
                    .Distinct()
                    .ToListAsync();

                var royaltySet = new HashSet<Guid>(royaltyBookIds);
                var snapshotItems = new List<(Guid BookId, bool IsRoyalty)>();

                if (dto.SelectedBookIds != null && dto.SelectedBookIds.Any())
                {
                    foreach (var bId in dto.SelectedBookIds.Distinct())
                    {
                        snapshotItems.Add((bId, royaltySet.Contains(bId)));
                    }
                }
                else if (planSelectedIds.Any())
                {
                    foreach (var bId in planSelectedIds.Distinct())
                    {
                        snapshotItems.Add((bId, royaltySet.Contains(bId)));
                    }
                }
                else
                {
                    if (plan.RoyaltyBookLimit != 0 && royaltyBookIds.Any())
                    {
                        var pickedRoyalty = plan.RoyaltyBookLimit < 0
                            ? royaltyBookIds
                            : royaltyBookIds.Take(plan.RoyaltyBookLimit).ToList();

                        foreach (var bId in pickedRoyalty)
                            snapshotItems.Add((bId, true));
                    }

                    if (plan.BasicBookLimit != 0)
                    {
                        var basicQuery = _dbContext.Books
                            .Where(b => b.IsPublished && !royaltyBookIds.Contains(b.Id))
                            .Select(b => b.Id);

                        var pickedBasic = plan.BasicBookLimit < 0
                            ? await basicQuery.ToListAsync()
                            : await basicQuery.Take(plan.BasicBookLimit).ToListAsync();

                        foreach (var bId in pickedBasic)
                            snapshotItems.Add((bId, false));
                    }
                }

                var includedBookIds = snapshotItems.Select(x => x.BookId).Distinct().ToList();

                string orderRef = $"PLAN-ORD-{DateTime.UtcNow:yyyyMMddHHmmss}";
                decimal totalPaid = plan.PriceIncludingTax;

                decimal basePrice = plan.TaxPercentage > 0
                    ? Math.Round(totalPaid / (1 + (plan.TaxPercentage / 100m)), 2)
                    : totalPaid;
                decimal taxAmount = Math.Max(0, totalPaid - basePrice);

                if (includedBookIds.Any() && totalPaid > 0)
                {
                    await _royaltyService.DistributeOrderRoyaltyAsync(
                        orderRef,
                        "Plan",
                        totalPaid,
                        includedBookIds
                    );
                }

                var vendorCredits = await _dbContext.VendorRoyaltyTransactions
                    .Where(t => t.OrderReferenceId == orderRef)
                    .ToListAsync();

                decimal totalVendorShare = vendorCredits.Sum(t => t.EarnedRoyaltyAmount);
                decimal platformShare = totalPaid - totalVendorShare;

                string targetEmail = !string.IsNullOrWhiteSpace(dto.UserEmail)
                    ? dto.UserEmail.Trim()
                    : (User?.Identity?.Name ?? "");

                if (!string.IsNullOrWhiteSpace(targetEmail))
                {
                    var appUser = await _dbContext.Users.FirstOrDefaultAsync(u =>
                        u.Email == targetEmail || u.UserName == targetEmail);

                    if (appUser != null)
                    {
                        DateTime nowUtc = DateTime.UtcNow;
                        int validityDays = plan.ValidityInDays > 0 ? plan.ValidityInDays : 30;
                        DateTime expiryUtc = nowUtc.AddDays(validityDays);

                        var newSub = new UserSubscription
                        {
                            Id = Guid.NewGuid(),
                            UserId = appUser.Id,
                            PlanId = plan.Id,
                            AmountPaid = totalPaid,
                            TaxAmount = taxAmount,
                            StartDate = nowUtc,
                            ExpiryDate = expiryUtc,
                            Status = "Active",
                            TransactionId = orderRef,
                            CreatedAt = nowUtc
                        };
                        _dbContext.UserSubscriptions.Add(newSub);

                        var customer = await _dbContext.Customers.FirstOrDefaultAsync(c =>
                            c.UserId == appUser.Id || c.EmailId == targetEmail);

                        if (customer == null)
                        {
                            var defaultBook = await _dbContext.Books.FirstOrDefaultAsync();
                            customer = new Customer
                            {
                                Id = Guid.NewGuid(),
                                CustId = "CUST-" + nowUtc.Ticks.ToString().Substring(10),
                                CustName = !string.IsNullOrWhiteSpace(appUser.FullName) ? appUser.FullName : targetEmail.Split('@')[0],
                                MobileNo = "N/A",
                                EmailId = appUser.Email ?? targetEmail,
                                Address1 = "Pending Profile Update",
                                Country = "India",
                                State = "N/A",
                                PostalCode = "000000",
                                UserId = appUser.Id,
                                BookId = includedBookIds.FirstOrDefault() != Guid.Empty
                                    ? includedBookIds.First()
                                    : (defaultBook?.Id ?? Guid.Empty),
                                PlanType = plan.PlanName,
                                AmountPaid = totalPaid,
                                TransactionId = orderRef,
                                PurchasedAt = nowUtc,
                                CreatedAt = nowUtc
                            };
                            _dbContext.Customers.Add(customer);
                        }
                        else
                        {
                            customer.UserId = appUser.Id;
                            customer.PlanType = plan.PlanName;
                            customer.AmountPaid = totalPaid;
                            customer.TransactionId = orderRef;
                            customer.PurchasedAt = nowUtc;
                        }

                        await _dbContext.SaveChangesAsync();
                        _dbContext.ChangeTracker.Clear();

                        if (!IsFreePlanRecord(plan, totalPaid, plan.PlanName))
                        {
                            foreach (var item in snapshotItems.DistinctBy(x => x.BookId))
                            {
                                await _dbContext.Database.ExecuteSqlRawAsync(
                                    "INSERT INTO PurchasedPlanSnapshots (Id, TransactionId, UserId, PlanName, BookId, IsRoyaltyBook, LockedAt) VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6})",
                                    Guid.NewGuid(), orderRef, appUser.Id, plan.PlanName, item.BookId, item.IsRoyalty, nowUtc);
                            }

                            var planBooksMeta = await _dbContext.Books
                                .Include(b => b.AuthorMaster)
                                .Where(b => includedBookIds.Contains(b.Id))
                                .ToDictionaryAsync(b => b.Id);

                            foreach (var bId in includedBookIds)
                            {
                                if (planBooksMeta.TryGetValue(bId, out var bk))
                                {
                                    await _dbContext.Database.ExecuteSqlRawAsync(
                                        @"INSERT INTO PurchasedBookMetadataSnapshots 
                                          (Id, TransactionId, BookId, ItemName, AuthorName, CoverImage, CategoryCode, NoOfPages, PriceAtPurchase, LockedAt) 
                                          VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6}, {7}, {8}, {9})",
                                        Guid.NewGuid(), orderRef, bk.Id, bk.ItemName ?? "Book",
                                        bk.AuthorMaster?.AuthorName ?? "B. Jain Author",
                                        bk.CoverImagePath ?? "/images/default-cover.png",
                                        bk.CategoryCode ?? "HOMEO", bk.NoOfPages, bk.Price, nowUtc);
                                }
                            }
                        }
                    }
                }

                return Ok(new
                {
                    success = true,
                    message = $"'{plan.PlanName}' Activated! Platform Share: ₹{platformShare:0.00} | Vendors Royalty: ₹{totalVendorShare:0.00}",
                    orderReferenceId = orderRef,
                    planName = plan.PlanName,
                    totalPaid = totalPaid,
                    platformShare70Percent = platformShare,
                    vendorRoyalty30Percent = totalVendorShare,
                    creditedVendorsCount = vendorCredits.Count
                });
            }
            catch (Exception ex)
            {
                string detailedError = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return BadRequest(new { success = false, message = "Subscription Error: " + detailedError });
            }
        }

        [HttpGet("my-subscription-status")]
        public async Task<IActionResult> GetMySubscriptionStatus()
        {
            var email = User?.Identity?.Name;
            if (string.IsNullOrEmpty(email))
                return Ok(new { hasActivePlan = false, hasProfile = false });

            var appUser = await _dbContext.Users.FirstOrDefaultAsync(u => u.Email == email || u.UserName == email);
            if (appUser == null)
                return Ok(new { hasActivePlan = false, hasProfile = false });

            var activeSub = await _dbContext.UserSubscriptions
                .Where(s => s.UserId == appUser.Id && s.Status == "Active" && s.ExpiryDate >= DateTime.UtcNow)
                .OrderByDescending(s => s.CreatedAt)
                .FirstOrDefaultAsync();

            var customer = await _dbContext.Customers.FirstOrDefaultAsync(c =>
                c.UserId == appUser.Id || c.EmailId == email);

            bool hasActivePlan = activeSub != null || (customer != null
                && !string.IsNullOrWhiteSpace(customer.PlanType)
                && customer.PlanType != "ProfileOnly");

            bool hasProfile = customer != null
                && !string.IsNullOrWhiteSpace(customer.MobileNo)
                && customer.MobileNo != "N/A"
                && !string.IsNullOrWhiteSpace(customer.Address1)
                && customer.Address1 != "Pending Profile Update";

            string activePlanName = "";
            if (activeSub != null)
            {
                var p = await _dbContext.Plans.FindAsync(activeSub.PlanId);
                activePlanName = p?.PlanName ?? customer?.PlanType ?? "Active Plan";
            }
            else
            {
                activePlanName = customer?.PlanType ?? "";
            }

            return Ok(new
            {
                hasActivePlan,
                hasProfile,
                planName = activePlanName,
                profile = customer
            });
        }

        [HttpGet("my-profile-membership")]
        public async Task<IActionResult> GetMyProfileMembership([FromQuery] string? userId = null)
        {
            try
            {
                ApplicationUser? appUser = null;
                if (!string.IsNullOrWhiteSpace(userId) && User.IsInRole("Admin"))
                {
                    appUser = await _dbContext.Users.FirstOrDefaultAsync(u => u.Id == userId);
                }
                else
                {
                    var identityEmail = User?.Identity?.Name;
                    if (string.IsNullOrEmpty(identityEmail))
                        return Ok(new { plans = new List<object>(), bundles = new List<object>() });

                    appUser = await _dbContext.Users.FirstOrDefaultAsync(u => u.Email == identityEmail || u.UserName == identityEmail);
                }

                if (appUser == null)
                    return Ok(new { plans = new List<object>(), bundles = new List<object>() });

                await EnsurePlanSnapshotTableAsync();
                string email = appUser.Email ?? appUser.UserName ?? "";

                object MapBookSafe(Book b, bool isRoyalty = false)
                {
                    var t = b.GetType();
                    string title = (t.GetProperty("ItemName")?.GetValue(b)
                                 ?? t.GetProperty("Title")?.GetValue(b)
                                 ?? t.GetProperty("Name")?.GetValue(b))?.ToString() ?? "Book";

                    var authorVal = t.GetProperty("AuthorName")?.GetValue(b);
                    if (authorVal == null || string.IsNullOrWhiteSpace(authorVal.ToString()))
                    {
                        var authorNav = t.GetProperty("Author")?.GetValue(b);
                        if (authorNav != null)
                        {
                            authorVal = authorNav.GetType().GetProperty("Name")?.GetValue(authorNav)
                                     ?? authorNav.GetType().GetProperty("FullName")?.GetValue(authorNav)
                                     ?? authorNav.GetType().GetProperty("AuthorName")?.GetValue(authorNav);
                        }
                    }
                    string author = !string.IsNullOrWhiteSpace(authorVal?.ToString()) ? authorVal.ToString()! : "B. Jain Author";

                    string cover = (t.GetProperty("CoverImage")?.GetValue(b)
                                 ?? t.GetProperty("CoverImagePath")?.GetValue(b)
                                 ?? t.GetProperty("ImagePath")?.GetValue(b)
                                 ?? t.GetProperty("Thumbnail")?.GetValue(b))?.ToString() ?? "/images/default-cover.png";

                    string category = (t.GetProperty("CategoryCode")?.GetValue(b)
                                    ?? t.GetProperty("Category")?.GetValue(b))?.ToString() ?? "HOMEO";

                    int pages = 0;
                    var pagesObj = t.GetProperty("TotalPages")?.GetValue(b)
                                ?? t.GetProperty("Pages")?.GetValue(b)
                                ?? t.GetProperty("PageCount")?.GetValue(b);
                    if (pagesObj != null) int.TryParse(pagesObj.ToString(), out pages);

                    return new
                    {
                        id = b.Id,
                        itemName = title,
                        authorName = author,
                        coverImage = cover,
                        categoryCode = category,
                        pages = pages,
                        isRoyalty = isRoyalty
                    };
                }

                var allPlans = await _dbContext.Plans.ToListAsync();
                var allBundles = await _dbContext.Bundles
                    .Include(b => b.BundleItems)
                    .ThenInclude(bi => bi.Book)
                    .ToListAsync();

                var royaltyBookIdList = await _dbContext.VendorRoyaltyRules
                    .Where(r => r.IsRoyaltyApplicable && (r.LiveStatus == null || r.LiveStatus == "" || r.LiveStatus == "Live" || r.LiveStatus == "Active"))
                    .Select(r => r.BookId.ToString())
                    .Distinct()
                    .ToListAsync();

                var royaltyBookIds = new HashSet<string>(royaltyBookIdList, StringComparer.OrdinalIgnoreCase);

                var rawBooks = await _dbContext.Books
                    .Include(b => b.Author)
                    .Where(b => b.IsPublished)
                    .ToListAsync();

                var booksByIdMap = rawBooks.ToDictionary(b => b.Id);

                var allPublishedBooks = rawBooks
                    .Select(b =>
                    {
                        var bType = b.GetType();
                        bool bookFlagRoyalty = false;
                        var isRoyProp = bType.GetProperty("IsRoyalty")?.GetValue(b) ?? bType.GetProperty("IsRoyaltyBook")?.GetValue(b);
                        if (isRoyProp is bool bBool && bBool) bookFlagRoyalty = true;

                        var vendorProp = bType.GetProperty("VendorId")?.GetValue(b);
                        if (vendorProp != null && vendorProp.ToString() != Guid.Empty.ToString()) bookFlagRoyalty = true;

                        bool isRoy = royaltyBookIds.Contains(b.Id.ToString()) || bookFlagRoyalty;
                        return new
                        {
                            BookEntity = b,
                            IsRoyalty = isRoy,
                            Mapped = MapBookSafe(b, isRoy)
                        };
                    })
                    .ToList();

                async Task<List<object>> ResolvePlanBooksAsync(string txnId, string planName, Plan? matchedPlan, bool isFreePlan)
                {
                    if (isFreePlan)
                    {
                        var liveResult = new List<object>();
                        var effectiveFreePlan = matchedPlan
                            ?? allPlans.FirstOrDefault(p => p.Id == StaticPlanDefaults.FreeStarterPlanId || p.IsAutoAssignedDefault);

                        if (effectiveFreePlan != null)
                        {
                            var liveSelectedIds = await _dbContext.PlanBooks
                                .Where(pb => pb.PlanId == effectiveFreePlan.Id)
                                .Select(pb => pb.BookId)
                                .Distinct()
                                .ToListAsync();

                            if (liveSelectedIds.Any())
                            {
                                foreach (var bId in liveSelectedIds)
                                {
                                    if (!booksByIdMap.TryGetValue(bId, out var bEntity)) continue;
                                    bool isRoy = royaltyBookIds.Contains(bId.ToString());
                                    liveResult.Add(MapBookSafe(bEntity, isRoy));
                                }
                                return liveResult;
                            }

                            if (effectiveFreePlan.RoyaltyBookLimit != 0)
                            {
                                var rItems = allPublishedBooks.Where(x => x.IsRoyalty).ToList();
                                var pickedR = effectiveFreePlan.RoyaltyBookLimit < 0 ? rItems : rItems.Take(effectiveFreePlan.RoyaltyBookLimit).ToList();
                                liveResult.AddRange(pickedR.Select(x => x.Mapped));
                            }

                            if (effectiveFreePlan.BasicBookLimit != 0)
                            {
                                var bItems = allPublishedBooks.Where(x => !x.IsRoyalty).ToList();
                                var pickedB = effectiveFreePlan.BasicBookLimit < 0 ? bItems : bItems.Take(effectiveFreePlan.BasicBookLimit).ToList();
                                liveResult.AddRange(pickedB.Select(x => x.Mapped));
                            }
                        }

                        return liveResult;
                    }

                    var lockedBookIds = await _dbContext.Database
                        .SqlQueryRaw<Guid>("SELECT BookId AS Value FROM PurchasedPlanSnapshots WHERE TransactionId = {0}", txnId)
                        .ToListAsync();

                    if (lockedBookIds.Any())
                    {
                        var frozenMeta = await _dbContext.Database
                            .SqlQueryRaw<PurchasedBookMetaRow>(
                                "SELECT TransactionId, BookId, ItemName, AuthorName, CoverImage, CategoryCode, NoOfPages FROM PurchasedBookMetadataSnapshots WHERE TransactionId = {0}",
                                txnId)
                            .ToListAsync();

                        return lockedBookIds
                            .Where(id => booksByIdMap.ContainsKey(id) || frozenMeta.Any(m => m.BookId == id))
                            .Select(id =>
                            {
                                bool isRoy = royaltyBookIds.Contains(id.ToString());
                                var snap = frozenMeta.FirstOrDefault(m => m.BookId == id);
                                if (snap != null)
                                {
                                    return (object)new
                                    {
                                        id = snap.BookId,
                                        itemName = snap.ItemName,
                                        authorName = snap.AuthorName,
                                        coverImage = snap.CoverImage,
                                        categoryCode = snap.CategoryCode,
                                        pages = snap.NoOfPages,
                                        isRoyalty = isRoy
                                    };
                                }
                                return MapBookSafe(booksByIdMap[id], isRoy);
                            })
                            .ToList();
                    }

                    var paidResult = new List<object>();
                    var toFreeze = new List<(Book BookEntity, bool IsRoyalty)>();

                    if (matchedPlan != null)
                    {
                        var adminSelectedIds = await _dbContext.PlanBooks
                            .Where(pb => pb.PlanId == matchedPlan.Id)
                            .Select(pb => pb.BookId)
                            .Distinct()
                            .ToListAsync();

                        if (adminSelectedIds.Any())
                        {
                            foreach (var bId in adminSelectedIds)
                            {
                                if (!booksByIdMap.TryGetValue(bId, out var bEntity)) continue;
                                bool isRoy = royaltyBookIds.Contains(bId.ToString());
                                paidResult.Add(MapBookSafe(bEntity, isRoy));
                                toFreeze.Add((bEntity, isRoy));
                            }
                        }
                        else
                        {
                            if (matchedPlan.RoyaltyBookLimit != 0)
                            {
                                var rItems = allPublishedBooks.Where(x => x.IsRoyalty).ToList();
                                var pickedR = matchedPlan.RoyaltyBookLimit < 0 ? rItems : rItems.Take(matchedPlan.RoyaltyBookLimit).ToList();
                                paidResult.AddRange(pickedR.Select(x => x.Mapped));
                                toFreeze.AddRange(pickedR.Select(x => (x.BookEntity, true)));
                            }

                            if (matchedPlan.BasicBookLimit != 0)
                            {
                                var bItems = allPublishedBooks.Where(x => !x.IsRoyalty).ToList();
                                var pickedB = matchedPlan.BasicBookLimit < 0 ? bItems : bItems.Take(matchedPlan.BasicBookLimit).ToList();
                                paidResult.AddRange(pickedB.Select(x => x.Mapped));
                                toFreeze.AddRange(pickedB.Select(x => (x.BookEntity, false)));
                            }
                        }
                    }

                    if (!string.IsNullOrWhiteSpace(txnId) && toFreeze.Any())
                    {
                        DateTime nowUtc = DateTime.UtcNow;
                        foreach (var item in toFreeze.DistinctBy(x => x.BookEntity.Id))
                        {
                            await _dbContext.Database.ExecuteSqlRawAsync(
                                "INSERT INTO PurchasedPlanSnapshots (Id, TransactionId, UserId, PlanName, BookId, IsRoyaltyBook, LockedAt) VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6})",
                                Guid.NewGuid(), txnId, appUser.Id, planName, item.BookEntity.Id, item.IsRoyalty, nowUtc);

                            await _dbContext.Database.ExecuteSqlRawAsync(
                                @"INSERT INTO PurchasedBookMetadataSnapshots 
                                  (Id, TransactionId, BookId, ItemName, AuthorName, CoverImage, CategoryCode, NoOfPages, PriceAtPurchase, LockedAt) 
                                  VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6}, {7}, {8}, {9})",
                                Guid.NewGuid(), txnId, item.BookEntity.Id, item.BookEntity.ItemName ?? "Book",
                                item.BookEntity.AuthorMaster?.AuthorName ?? "B. Jain Author",
                                item.BookEntity.CoverImagePath ?? "/images/default-cover.png",
                                item.BookEntity.CategoryCode ?? "HOMEO", item.BookEntity.NoOfPages, item.BookEntity.Price, nowUtc);
                        }
                    }

                    return paidResult;
                }

                var activePlansList = new List<object>();
                var purchasedBundlesList = new List<object>();
                var addedTxnIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                var userSubs = await _dbContext.UserSubscriptions
                    .Where(s => s.UserId == appUser.Id)
                    .OrderByDescending(s => s.CreatedAt)
                    .ToListAsync();

                foreach (var sub in userSubs)
                {
                    var matchedPlan = allPlans.FirstOrDefault(p => p.Id == sub.PlanId);
                    string pName = matchedPlan?.PlanName ?? "Subscription Plan";
                    string txnId = !string.IsNullOrWhiteSpace(sub.TransactionId)
                        ? sub.TransactionId
                        : $"SUB-{sub.Id.ToString("N").Substring(0, 8).ToUpper()}";

                    int validityDays = matchedPlan?.ValidityInDays ?? Math.Max(1, (int)(sub.ExpiryDate - sub.StartDate).TotalDays);
                    int remainingDays = Math.Max(0, (int)Math.Ceiling((sub.ExpiryDate - DateTime.UtcNow).TotalDays));
                    bool isCurrentlyActive = (sub.Status == "Active") && (DateTime.UtcNow <= sub.ExpiryDate);
                    bool isFreePlan = IsFreePlanRecord(matchedPlan, sub.AmountPaid, pName);

                    addedTxnIds.Add(txnId);

                    var planBooks = await ResolvePlanBooksAsync(txnId, pName, matchedPlan, isFreePlan);

                    activePlansList.Add(new
                    {
                        planName = pName,
                        billingPeriod = matchedPlan?.BillingPeriod ?? $"{validityDays} Days",
                        validityDays = validityDays,
                        startDate = sub.StartDate,
                        endDate = sub.ExpiryDate,
                        remainingDays = remainingDays,
                        isActive = isCurrentlyActive,
                        isFreePlan = isFreePlan,
                        amountPaid = sub.AmountPaid,
                        transactionId = txnId,
                        books = planBooks
                    });
                }

                var customerRecords = await _dbContext.Customers
                    .Where(c => c.UserId == appUser.Id || (!string.IsNullOrEmpty(email) && c.EmailId.ToLower() == email.ToLower()))
                    .OrderByDescending(c => c.PurchasedAt)
                    .ToListAsync();

                foreach (var rec in customerRecords)
                {
                    if (string.IsNullOrWhiteSpace(rec.PlanType) || rec.PlanType == "ProfileOnly")
                        continue;

                    if (!string.IsNullOrWhiteSpace(rec.TransactionId) && addedTxnIds.Contains(rec.TransactionId))
                        continue;

                    var matchedBundle = allBundles.FirstOrDefault(b =>
                    {
                        var bNameObj = b.GetType().GetProperty("BundleName")?.GetValue(b)
                                    ?? b.GetType().GetProperty("Name")?.GetValue(b)
                                    ?? b.GetType().GetProperty("Title")?.GetValue(b);
                        string bName = bNameObj?.ToString() ?? "";

                        return !string.IsNullOrWhiteSpace(bName) &&
                               (rec.PlanType.Equals(bName, StringComparison.OrdinalIgnoreCase) ||
                                rec.PlanType.Contains(bName, StringComparison.OrdinalIgnoreCase));
                    });

                    if (matchedBundle != null)
                    {
                        string resolvedBundleName = (matchedBundle.GetType().GetProperty("BundleName")?.GetValue(matchedBundle)
                                                  ?? matchedBundle.GetType().GetProperty("Name")?.GetValue(matchedBundle)
                                                  ?? matchedBundle.GetType().GetProperty("Title")?.GetValue(matchedBundle))?.ToString()
                                                  ?? rec.PlanType.Split('|')[0].Replace("Bundle:", "").Trim();

                        List<object> bundleBooks;
                        var lockedBundleIds = new List<Guid>();
                        try
                        {
                            lockedBundleIds = await _dbContext.Database
                                .SqlQueryRaw<Guid>("SELECT BookId AS Value FROM PurchasedBundleSnapshots WHERE TransactionId = {0}", rec.TransactionId)
                                .ToListAsync();
                        }
                        catch { }

                        if (lockedBundleIds.Any())
                        {
                            bundleBooks = lockedBundleIds
                                .Where(id => booksByIdMap.ContainsKey(id))
                                .Select(id => MapBookSafe(booksByIdMap[id], royaltyBookIds.Contains(id.ToString())))
                                .ToList();
                        }
                        else
                        {
                            bundleBooks = matchedBundle.BundleItems
                                .Where(bi => bi.Book != null)
                                .Select(bi => MapBookSafe(bi.Book!, royaltyBookIds.Contains(bi.Book!.Id.ToString())))
                                .ToList();
                        }

                        purchasedBundlesList.Add(new
                        {
                            bundleId = matchedBundle.Id,
                            bundleName = resolvedBundleName,
                            purchasedDate = rec.PurchasedAt != default ? rec.PurchasedAt : rec.CreatedAt,
                            amountPaid = rec.AmountPaid,
                            transactionId = rec.TransactionId,
                            books = bundleBooks
                        });
                        continue;
                    }

                    if (userSubs.Any()) continue;

                    var matchedPlan = allPlans.FirstOrDefault(p =>
                        p.PlanName.Equals(rec.PlanType, StringComparison.OrdinalIgnoreCase));

                    int validityDays = matchedPlan?.ValidityInDays ?? 30;
                    DateTime startDate = rec.PurchasedAt != default ? rec.PurchasedAt : rec.CreatedAt;
                    if (startDate == default) startDate = DateTime.UtcNow;
                    DateTime endDate = startDate.AddDays(validityDays);
                    string legacyTxn = !string.IsNullOrWhiteSpace(rec.TransactionId) ? rec.TransactionId : $"LEG-{rec.Id:N}";
                    bool isFreePlan = IsFreePlanRecord(matchedPlan, rec.AmountPaid, rec.PlanType);

                    var legacyPlanBooks = await ResolvePlanBooksAsync(legacyTxn, rec.PlanType, matchedPlan, isFreePlan);

                    activePlansList.Add(new
                    {
                        planName = rec.PlanType,
                        billingPeriod = matchedPlan?.BillingPeriod ?? $"{validityDays} Days",
                        validityDays = validityDays,
                        startDate = startDate,
                        endDate = endDate,
                        remainingDays = Math.Max(0, (int)Math.Ceiling((endDate - DateTime.UtcNow).TotalDays)),
                        isActive = DateTime.UtcNow <= endDate,
                        isFreePlan = isFreePlan,
                        amountPaid = rec.AmountPaid,
                        transactionId = legacyTxn,
                        books = legacyPlanBooks
                    });
                }

                return Ok(new
                {
                    plans = activePlansList,
                    bundles = purchasedBundlesList
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { success = false, message = ex.Message });
            }
        }

        private class PlanSelectedBookRow
        {
            public Guid PlanId { get; set; }
            public Guid BookId { get; set; }
        }

        private class PurchasedBookMetaRow
        {
            public string TransactionId { get; set; } = "";
            public Guid BookId { get; set; }
            public string ItemName { get; set; } = "";
            public string AuthorName { get; set; } = "";
            public string CoverImage { get; set; } = "";
            public string CategoryCode { get; set; } = "";
            public int NoOfPages { get; set; }
        }
    }
}