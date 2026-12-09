using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Domain.Entities;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;


namespace Web.Controllers
{
    [ApiController]
    [Route("api/subscription")]
    [Authorize]
    public class SubscriptionCheckoutController : ControllerBase
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly IRoyaltyDistributionService _royaltyService;

        private const decimal MonthlyDefaultPrice = 399m;
        private const decimal AnnualDefaultPrice = 1999m;
        private const decimal DefaultGstRate = 18m;

        public SubscriptionCheckoutController(
            ApplicationDbContext dbContext,
            UserManager<ApplicationUser> userManager,
            IRoyaltyDistributionService royaltyService)
        {
            _dbContext = dbContext;
            _userManager = userManager;
            _royaltyService = royaltyService;
        }

        private async Task EnsureCheckoutTablesAndColumnsAsync()
        {
            const string sql = @"
                IF OBJECT_ID('dbo.UserSubscriptions', 'U') IS NOT NULL
                BEGIN
                    IF COL_LENGTH('dbo.UserSubscriptions', 'BillingFrequency') IS NULL
                        ALTER TABLE dbo.UserSubscriptions ADD BillingFrequency NVARCHAR(50) NOT NULL DEFAULT 'Monthly';
                    IF COL_LENGTH('dbo.UserSubscriptions', 'AutoRenewEnabled') IS NULL
                        ALTER TABLE dbo.UserSubscriptions ADD AutoRenewEnabled BIT NOT NULL DEFAULT 0;
                    IF COL_LENGTH('dbo.UserSubscriptions', 'MandateStatus') IS NULL
                        ALTER TABLE dbo.UserSubscriptions ADD MandateStatus NVARCHAR(40) NOT NULL DEFAULT 'Inactive';
                    IF COL_LENGTH('dbo.UserSubscriptions', 'NextRenewalDate') IS NULL
                        ALTER TABLE dbo.UserSubscriptions ADD NextRenewalDate DATETIME2 NULL;
                    IF COL_LENGTH('dbo.UserSubscriptions', 'CancelledAt') IS NULL
                        ALTER TABLE dbo.UserSubscriptions ADD CancelledAt DATETIME2 NULL;
                    IF COL_LENGTH('dbo.UserSubscriptions', 'SavedPaymentMethodId') IS NULL
                        ALTER TABLE dbo.UserSubscriptions ADD SavedPaymentMethodId UNIQUEIDENTIFIER NULL;
                END

                IF OBJECT_ID('dbo.SavedPaymentMethods', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SavedPaymentMethods (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        UserId NVARCHAR(450) NOT NULL,
                        PaymentMethodType NVARCHAR(40) NOT NULL,
                        GatewayToken NVARCHAR(100) NULL,
                        ProviderName NVARCHAR(100) NULL,
                        Last4Digits NVARCHAR(20) NULL,
                        MaskedIdentifier NVARCHAR(150) NULL,
                        ExpiryMonth INT NULL,
                        ExpiryYear INT NULL,
                        IsDefault BIT NOT NULL DEFAULT 1,
                        IsActive BIT NOT NULL DEFAULT 1,
                        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                    );
                    CREATE INDEX IX_SavedPaymentMethods_UserId ON dbo.SavedPaymentMethods(UserId);
                END

                IF OBJECT_ID('dbo.SubscriptionOrderIntents', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SubscriptionOrderIntents (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        OrderReferenceId NVARCHAR(100) NOT NULL,
                        UserId NVARCHAR(450) NOT NULL,
                        PlanId UNIQUEIDENTIFIER NOT NULL,
                        PlanName NVARCHAR(150) NOT NULL,
                        BillingFrequency NVARCHAR(50) NOT NULL,
                        ValidityInDays INT NOT NULL,
                        BaseAmount DECIMAL(18,2) NOT NULL,
                        GstPercentage DECIMAL(18,2) NOT NULL,
                        GstAmount DECIMAL(18,2) NOT NULL,
                        FinalPayableAmount DECIMAL(18,2) NOT NULL,
                        SelectedPaymentMethod NVARCHAR(40) NOT NULL,
                        SavedPaymentMethodId UNIQUEIDENTIFIER NULL,
                        SavePaymentMethod BIT NOT NULL DEFAULT 0,
                        EnableAutoRenewal BIT NOT NULL DEFAULT 0,
                        RecurringConsentAccepted BIT NOT NULL DEFAULT 0,
                        TermsAccepted BIT NOT NULL DEFAULT 0,
                        Status NVARCHAR(40) NOT NULL,
                        FailureReason NVARCHAR(300) NULL,
                        PreviewStartDate DATETIME2 NOT NULL,
                        PreviewNextRenewalDate DATETIME2 NOT NULL,
                        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                        CompletedAt DATETIME2 NULL
                    );
                    CREATE INDEX IX_SubscriptionOrderIntents_OrderRef ON dbo.SubscriptionOrderIntents(OrderReferenceId);
                END

                IF OBJECT_ID('dbo.SubscriptionPaymentTransactions', 'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.SubscriptionPaymentTransactions (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        TransactionId NVARCHAR(120) NOT NULL,
                        OrderReferenceId NVARCHAR(100) NOT NULL,
                        UserId NVARCHAR(450) NOT NULL,
                        PlanId UNIQUEIDENTIFIER NOT NULL,
                        PlanName NVARCHAR(150) NOT NULL,
                        BillingFrequency NVARCHAR(50) NOT NULL,
                        BaseAmount DECIMAL(18,2) NOT NULL,
                        GstAmount DECIMAL(18,2) NOT NULL,
                        AmountPaid DECIMAL(18,2) NOT NULL,
                        PaymentMethod NVARCHAR(40) NOT NULL,
                        MaskedPaymentMethod NVARCHAR(150) NULL,
                        PaymentStatus NVARCHAR(40) NOT NULL,
                        MandateStatus NVARCHAR(40) NOT NULL,
                        GatewayPaymentId NVARCHAR(150) NULL,
                        Remarks NVARCHAR(300) NULL,
                        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                    );
                    CREATE INDEX IX_SubscriptionPaymentTransactions_UserId ON dbo.SubscriptionPaymentTransactions(UserId);
                END";

            await _dbContext.Database.ExecuteSqlRawAsync(sql);
        }

        private async Task<ApplicationUser?> ResolveCurrentUserAsync()
        {
            var user = await _userManager.GetUserAsync(User);
            if (user != null) return user;

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!string.IsNullOrWhiteSpace(userId))
                user = await _userManager.FindByIdAsync(userId);

            if (user == null && !string.IsNullOrWhiteSpace(User.Identity?.Name))
                user = await _dbContext.Users.FirstOrDefaultAsync(u =>
                    u.Email == User.Identity.Name || u.UserName == User.Identity.Name);

            return user;
        }

        private static string NormalizeBillingFrequency(string? billingPeriod, int validityDays)
        {
            if (!string.IsNullOrWhiteSpace(billingPeriod))
            {
                var b = billingPeriod.Trim();
                if (b.Equals("Annually", StringComparison.OrdinalIgnoreCase) ||
                    b.Equals("Annual", StringComparison.OrdinalIgnoreCase) ||
                    b.Equals("Yearly", StringComparison.OrdinalIgnoreCase) ||
                    b.Contains("Year", StringComparison.OrdinalIgnoreCase))
                {
                    return "Annually";
                }
            }
            return validityDays >= 360 ? "Annually" : "Monthly";
        }

        private static (decimal BaseAmount, decimal GstPercentage, decimal GstAmount, decimal FinalPayableAmount) CalculateTaxBreakdown(
            Plan plan, string billingFrequency)
        {
            decimal gstPct = plan.TaxPercentage > 0 ? plan.TaxPercentage : DefaultGstRate;

            decimal rawPrice = plan.PriceIncludingTax;
            if (rawPrice <= 0m)
            {
                rawPrice = string.Equals(billingFrequency, "Annually", StringComparison.OrdinalIgnoreCase)
                    ? AnnualDefaultPrice
                    : MonthlyDefaultPrice;
            }

            decimal finalPayable = Math.Round(rawPrice, 2);
            decimal baseAmount = gstPct > 0
                ? Math.Round(finalPayable / (1m + (gstPct / 100m)), 2)
                : finalPayable;
            decimal gstAmount = Math.Max(0m, Math.Round(finalPayable - baseAmount, 2));

            return (baseAmount, gstPct, gstAmount, finalPayable);
        }

        [HttpGet("checkout-context")]
        public async Task<IActionResult> GetCheckoutContext([FromQuery] Guid? planId = null, [FromQuery] string? billingCycle = null)
        {
            var user = await ResolveCurrentUserAsync();
            if (user == null) return Unauthorized(new { success = false, message = "User session invalid." });

            await EnsureCheckoutTablesAndColumnsAsync();

            var customer = await _dbContext.Customers
                .AsNoTracking()
                .Where(c => c.UserId == user.Id || (!string.IsNullOrEmpty(user.Email) && c.EmailId == user.Email))
                .OrderByDescending(c => c.CreatedAt)
                .FirstOrDefaultAsync();

            string fullName = !string.IsNullOrWhiteSpace(user.FullName)
                ? user.FullName
                : (!string.IsNullOrWhiteSpace(customer?.CustName) ? customer!.CustName : (user.Email?.Split('@')[0] ?? "Reader"));

            string email = user.Email ?? customer?.EmailId ?? string.Empty;

            string mobile = !string.IsNullOrWhiteSpace(user.MobileNumber)
                ? user.MobileNumber
                : (!string.IsNullOrWhiteSpace(user.PhoneNumber)
                    ? user.PhoneNumber
                    : ((customer?.MobileNo == "N/A" ? "" : customer?.MobileNo) ?? string.Empty));

            var activePlans = await _dbContext.Plans
                .AsNoTracking()
                .Where(p => p.IsActive && p.PriceIncludingTax > 0)
                .OrderBy(p => p.PriceIncludingTax)
                .ToListAsync();

            var planOptions = activePlans.Select(p =>
            {
                var freq = NormalizeBillingFrequency(p.BillingPeriod, p.ValidityInDays);
                var calc = CalculateTaxBreakdown(p, freq);
                return new
                {
                    id = p.Id,
                    planName = p.PlanName,
                    description = p.Description,
                    billingFrequency = freq,
                    validityInDays = p.ValidityInDays > 0 ? p.ValidityInDays : (freq == "Annually" ? 365 : 30),
                    baseAmount = calc.BaseAmount,
                    gstPercentage = calc.GstPercentage,
                    gstAmount = calc.GstAmount,
                    finalPayableAmount = calc.FinalPayableAmount,
                    maxBookLimit = p.MaxBookLimit
                };
            }).ToList();

            var savedMethods = await _dbContext.SavedPaymentMethods
                .AsNoTracking()
                .Where(m => m.UserId == user.Id && m.IsActive)
                .OrderByDescending(m => m.IsDefault)
                .ThenByDescending(m => m.CreatedAt)
                .Select(m => new
                {
                    m.Id,
                    m.PaymentMethodType,
                    m.ProviderName,
                    m.Last4Digits,
                    m.MaskedIdentifier,
                    m.ExpiryMonth,
                    m.ExpiryYear,
                    m.IsDefault
                })
                .ToListAsync();

            return Ok(new
            {
                success = true,
                profile = new
                {
                    userId = user.Id,
                    fullName,
                    email,
                    mobileNumber = mobile
                },
                requestedPlanId = planId,
                requestedBillingCycle = billingCycle,
                plans = planOptions,
                savedPaymentMethods = savedMethods,
                paymentMethods = new[] { "Card", "UPI", "NetBanking" }
            });
        }

        [HttpPost("review-order")]
        public async Task<IActionResult> PrepareOrderReview([FromBody] PrepareOrderReviewDto dto)
        {
            if (dto == null || dto.PlanId == Guid.Empty)
                return BadRequest(new { success = false, message = "Valid PlanId is required." });

            if (!dto.TermsAccepted)
                return BadRequest(new { success = false, message = "Please accept the Terms & Conditions to review your order." });

            if (dto.EnableAutoRenewal && !dto.RecurringConsentAccepted)
                return BadRequest(new
                {
                    success = false,
                    message = "Explicit consent is required to enable Automatic Renewal / Auto-Debit."
                });

            var user = await ResolveCurrentUserAsync();
            if (user == null) return Unauthorized(new { success = false, message = "User session invalid." });

            await EnsureCheckoutTablesAndColumnsAsync();

            var plan = await _dbContext.Plans
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == dto.PlanId && p.IsActive);

            if (plan == null)
                return NotFound(new { success = false, message = "Selected subscription plan not found or inactive." });

            string billingFrequency = NormalizeBillingFrequency(plan.BillingPeriod, plan.ValidityInDays);
            int validityDays = plan.ValidityInDays > 0
                ? plan.ValidityInDays
                : (billingFrequency == "Annually" ? 365 : 30);

            var calc = CalculateTaxBreakdown(plan, billingFrequency);

            user.FullName = dto.FullName.Trim();
            user.MobileNumber = dto.MobileNumber.Trim();
            user.PhoneNumber = dto.MobileNumber.Trim();
            await _userManager.UpdateAsync(user);

            Guid? resolvedPaymentMethodId = dto.SavedPaymentMethodId;
            string maskedDisplay = !string.IsNullOrWhiteSpace(dto.MaskedIdentifier)
                ? dto.MaskedIdentifier.Trim()
                : (!string.IsNullOrWhiteSpace(dto.Last4Digits)
                    ? $"•••• {dto.Last4Digits.Trim()}"
                    : $"{dto.PaymentMethod} Account");

            if (dto.SavePaymentMethod)
            {
                var existingDefaults = await _dbContext.SavedPaymentMethods
                    .Where(m => m.UserId == user.Id && m.IsActive)
                    .ToListAsync();
                foreach (var item in existingDefaults) item.IsDefault = false;

                var savedMethod = new SavedPaymentMethod
                {
                    Id = Guid.NewGuid(),
                    UserId = user.Id,
                    PaymentMethodType = dto.PaymentMethod.Trim(),
                    GatewayToken = !string.IsNullOrWhiteSpace(dto.GatewayPaymentToken)
                        ? dto.GatewayPaymentToken.Trim()
                        : $"TOK_{Guid.NewGuid():N}".Substring(0, 20).ToUpper(),
                    ProviderName = string.IsNullOrWhiteSpace(dto.PaymentProvider) ? dto.PaymentMethod.Trim() : dto.PaymentProvider.Trim(),
                    Last4Digits = string.IsNullOrWhiteSpace(dto.Last4Digits) ? null : dto.Last4Digits.Trim(),
                    MaskedIdentifier = maskedDisplay,
                    IsDefault = true,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                _dbContext.SavedPaymentMethods.Add(savedMethod);
                resolvedPaymentMethodId = savedMethod.Id;
            }

            DateTime startPreview = DateTime.UtcNow;
            DateTime renewalPreview = startPreview.AddDays(validityDays);
            string orderRef = $"RX-ORD-{startPreview:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6].ToUpper()}";

            var intent = new SubscriptionOrderIntent
            {
                Id = Guid.NewGuid(),
                OrderReferenceId = orderRef,
                UserId = user.Id,
                PlanId = plan.Id,
                PlanName = plan.PlanName,
                BillingFrequency = billingFrequency,
                ValidityInDays = validityDays,
                BaseAmount = calc.BaseAmount,
                GstPercentage = calc.GstPercentage,
                GstAmount = calc.GstAmount,
                FinalPayableAmount = calc.FinalPayableAmount,
                SelectedPaymentMethod = dto.PaymentMethod.Trim(),
                SavedPaymentMethodId = resolvedPaymentMethodId,
                SavePaymentMethod = dto.SavePaymentMethod,
                EnableAutoRenewal = dto.EnableAutoRenewal,
                RecurringConsentAccepted = dto.EnableAutoRenewal && dto.RecurringConsentAccepted,
                TermsAccepted = dto.TermsAccepted,
                Status = "ReviewPending",
                PreviewStartDate = startPreview,
                PreviewNextRenewalDate = renewalPreview,
                CreatedAt = startPreview
            };

            _dbContext.SubscriptionOrderIntents.Add(intent);
            await _dbContext.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                orderReferenceId = orderRef,
                review = new
                {
                    orderReferenceId = orderRef,
                    subscriber = new
                    {
                        fullName = dto.FullName.Trim(),
                        email = dto.Email.Trim(),
                        mobileNumber = dto.MobileNumber.Trim()
                    },
                    selectedPlanId = plan.Id,
                    selectedPlanName = plan.PlanName,
                    subscriptionDuration = $"{validityDays} Days",
                    billingFrequency,
                    baseAmount = calc.BaseAmount,
                    gstPercentage = calc.GstPercentage,
                    gstAmount = calc.GstAmount,
                    finalPayableAmount = calc.FinalPayableAmount,
                    paymentMethod = dto.PaymentMethod.Trim(),
                    maskedPaymentMethod = maskedDisplay,
                    savePaymentMethod = dto.SavePaymentMethod,
                    autoRenewalEnabled = dto.EnableAutoRenewal,
                    autoRenewalStatusLabel = dto.EnableAutoRenewal
                        ? $"Enabled — Auto-debited {billingFrequency}"
                        : "Disabled (Manual Renewal)",
                    nextRenewalDate = renewalPreview,
                    nextRenewalAmount = calc.FinalPayableAmount,
                    termsAccepted = dto.TermsAccepted,
                    recurringConsentAccepted = intent.RecurringConsentAccepted,
                    canGoBackAndChangePlan = true
                }
            });
        }

        [HttpPost("confirm-payment")]
        public async Task<IActionResult> ConfirmPayment([FromBody] ConfirmSubscriptionPaymentDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.OrderReferenceId))
                return BadRequest(new { success = false, message = "OrderReferenceId is required." });

            var user = await ResolveCurrentUserAsync();
            if (user == null) return Unauthorized(new { success = false, message = "User session invalid." });

            await EnsureCheckoutTablesAndColumnsAsync();

            var intent = await _dbContext.SubscriptionOrderIntents
                .FirstOrDefaultAsync(o => o.OrderReferenceId == dto.OrderReferenceId.Trim() && o.UserId == user.Id);

            if (intent == null)
                return NotFound(new { success = false, message = "Order review record not found." });

            var plan = await _dbContext.Plans.FirstOrDefaultAsync(p => p.Id == intent.PlanId);
            if (plan == null)
                return NotFound(new { success = false, message = "Associated plan not found." });

            string outcome = (dto.GatewayOutcome ?? "Success").Trim();
            string txnId = $"TXN-{DateTime.UtcNow:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6].ToUpper()}";

            string maskedMethod = intent.SelectedPaymentMethod;
            if (intent.SavedPaymentMethodId.HasValue)
            {
                var saved = await _dbContext.SavedPaymentMethods
                    .AsNoTracking()
                    .FirstOrDefaultAsync(m => m.Id == intent.SavedPaymentMethodId.Value);
                if (saved != null && !string.IsNullOrWhiteSpace(saved.MaskedIdentifier))
                    maskedMethod = saved.MaskedIdentifier!;
            }

            if (outcome.Equals("Failed", StringComparison.OrdinalIgnoreCase))
            {
                intent.Status = "PaymentFailed";
                intent.FailureReason = string.IsNullOrWhiteSpace(dto.FailureReason)
                    ? "Payment authorization declined by issuing bank / gateway."
                    : dto.FailureReason.Trim();

                _dbContext.SubscriptionPaymentTransactions.Add(new SubscriptionPaymentTransaction
                {
                    Id = Guid.NewGuid(),
                    TransactionId = txnId,
                    OrderReferenceId = intent.OrderReferenceId,
                    UserId = user.Id,
                    PlanId = plan.Id,
                    PlanName = plan.PlanName,
                    BillingFrequency = intent.BillingFrequency,
                    BaseAmount = intent.BaseAmount,
                    GstAmount = intent.GstAmount,
                    AmountPaid = intent.FinalPayableAmount,
                    PaymentMethod = intent.SelectedPaymentMethod,
                    MaskedPaymentMethod = maskedMethod,
                    PaymentStatus = "Payment Failed",
                    MandateStatus = intent.EnableAutoRenewal ? "Failed" : "Not Requested",
                    GatewayPaymentId = dto.GatewayPaymentId,
                    Remarks = intent.FailureReason,
                    CreatedAt = DateTime.UtcNow
                });

                await _dbContext.SaveChangesAsync();

                return Ok(new
                {
                    success = false,
                    paymentStatus = "Payment Failed",
                    subscriptionStatus = "Not Activated",
                    mandateSetupStatus = intent.EnableAutoRenewal ? "Failed" : "Not Requested",
                    orderReferenceId = intent.OrderReferenceId,
                    transactionId = txnId,
                    message = intent.FailureReason
                });
            }

            if (outcome.Equals("Pending", StringComparison.OrdinalIgnoreCase))
            {
                intent.Status = "PaymentPending";

                _dbContext.SubscriptionPaymentTransactions.Add(new SubscriptionPaymentTransaction
                {
                    Id = Guid.NewGuid(),
                    TransactionId = txnId,
                    OrderReferenceId = intent.OrderReferenceId,
                    UserId = user.Id,
                    PlanId = plan.Id,
                    PlanName = plan.PlanName,
                    BillingFrequency = intent.BillingFrequency,
                    BaseAmount = intent.BaseAmount,
                    GstAmount = intent.GstAmount,
                    AmountPaid = intent.FinalPayableAmount,
                    PaymentMethod = intent.SelectedPaymentMethod,
                    MaskedPaymentMethod = maskedMethod,
                    PaymentStatus = "Payment Pending",
                    MandateStatus = intent.EnableAutoRenewal ? "Pending Authorization" : "Not Requested",
                    GatewayPaymentId = dto.GatewayPaymentId,
                    Remarks = "Awaiting payment gateway confirmation.",
                    CreatedAt = DateTime.UtcNow
                });

                await _dbContext.SaveChangesAsync();

                return Ok(new
                {
                    success = true,
                    paymentStatus = "Payment Pending",
                    subscriptionStatus = "Pending Activation",
                    mandateSetupStatus = intent.EnableAutoRenewal ? "Pending Authorization" : "Not Requested",
                    orderReferenceId = intent.OrderReferenceId,
                    transactionId = txnId,
                    message = "Payment is pending confirmation. Your dashboard will update once confirmed."
                });
            }

            DateTime nowUtc = DateTime.UtcNow;
            DateTime expiryUtc = nowUtc.AddDays(intent.ValidityInDays);
            Guid newSubId = Guid.NewGuid();
            string mandateStatus = intent.EnableAutoRenewal ? "Active" : "Not Requested";

            await _dbContext.Database.ExecuteSqlRawAsync(
                @"UPDATE dbo.UserSubscriptions
                  SET Status = 'Replaced',
                      AutoRenewEnabled = 0,
                      MandateStatus = CASE WHEN MandateStatus = 'Active' THEN 'Superseded' ELSE MandateStatus END
                  WHERE UserId = {0} AND Status = 'Active'",
                user.Id);

            await _dbContext.Database.ExecuteSqlRawAsync(
                @"INSERT INTO dbo.UserSubscriptions
                  (Id, UserId, PlanId, AmountPaid, TaxAmount, StartDate, ExpiryDate, Status, TransactionId, CreatedAt,
                   BillingFrequency, AutoRenewEnabled, MandateStatus, NextRenewalDate, CancelledAt, SavedPaymentMethodId)
                  VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6}, 'Active', {7}, {8}, {9}, {10}, {11}, {12}, NULL, {13})",
                newSubId,
                user.Id,
                plan.Id,
                intent.FinalPayableAmount,
                intent.GstAmount,
                nowUtc,
                expiryUtc,
                txnId,
                nowUtc,
                intent.BillingFrequency,
                intent.EnableAutoRenewal ? 1 : 0,
                mandateStatus,
                intent.EnableAutoRenewal ? (object)expiryUtc : DBNull.Value,
                intent.SavedPaymentMethodId.HasValue ? (object)intent.SavedPaymentMethodId.Value : DBNull.Value);

            var includedBookIds = await _dbContext.PlanBooks
                .Where(pb => pb.PlanId == plan.Id)
                .Select(pb => pb.BookId)
                .Distinct()
                .ToListAsync();

            if (dto.SelectedBookIds != null && dto.SelectedBookIds.Any())
                includedBookIds = dto.SelectedBookIds.Distinct().ToList();

            if (includedBookIds.Any() && intent.FinalPayableAmount > 0m)
            {
                await _royaltyService.DistributeOrderRoyaltyAsync(
                    txnId,
                    "Plan",
                    intent.FinalPayableAmount,
                    includedBookIds
                );
            }

            var customer = await _dbContext.Customers.FirstOrDefaultAsync(c =>
                c.UserId == user.Id || (!string.IsNullOrEmpty(user.Email) && c.EmailId == user.Email));

            if (customer == null)
            {
                var defaultBook = await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync();
                customer = new Customer
                {
                    Id = Guid.NewGuid(),
                    CustId = "CUST-" + nowUtc.Ticks.ToString().Substring(10),
                    CustName = !string.IsNullOrWhiteSpace(user.FullName) ? user.FullName : (user.Email?.Split('@')[0] ?? "Reader"),
                    MobileNo = !string.IsNullOrWhiteSpace(user.MobileNumber) ? user.MobileNumber : "N/A",
                    EmailId = user.Email ?? "reader@bjainrx.com",
                    Address1 = "Profile Address",
                    Country = user.Country ?? "India",
                    State = "N/A",
                    PostalCode = "000000",
                    UserId = user.Id,
                    BookId = includedBookIds.FirstOrDefault() != Guid.Empty
                        ? includedBookIds.First()
                        : (defaultBook?.Id ?? Guid.Empty),
                    PlanType = plan.PlanName,
                    AmountPaid = intent.FinalPayableAmount,
                    TransactionId = txnId,
                    PurchasedAt = nowUtc,
                    CreatedAt = nowUtc
                };
                _dbContext.Customers.Add(customer);
            }
            else
            {
                customer.UserId = user.Id;
                customer.PlanType = plan.PlanName;
                customer.AmountPaid = intent.FinalPayableAmount;
                customer.TransactionId = txnId;
                customer.PurchasedAt = nowUtc;
            }

            intent.Status = "Completed";
            intent.CompletedAt = nowUtc;

            _dbContext.SubscriptionPaymentTransactions.Add(new SubscriptionPaymentTransaction
            {
                Id = Guid.NewGuid(),
                TransactionId = txnId,
                OrderReferenceId = intent.OrderReferenceId,
                UserId = user.Id,
                PlanId = plan.Id,
                PlanName = plan.PlanName,
                BillingFrequency = intent.BillingFrequency,
                BaseAmount = intent.BaseAmount,
                GstAmount = intent.GstAmount,
                AmountPaid = intent.FinalPayableAmount,
                PaymentMethod = intent.SelectedPaymentMethod,
                MaskedPaymentMethod = maskedMethod,
                PaymentStatus = "Payment Successful",
                MandateStatus = mandateStatus,
                GatewayPaymentId = dto.GatewayPaymentId ?? $"GW_{Guid.NewGuid():N}"[..16].ToUpper(),
                Remarks = intent.EnableAutoRenewal
                    ? $"Subscription activated with {intent.BillingFrequency} auto-renewal mandate."
                    : "Subscription activated (manual renewal).",
                CreatedAt = nowUtc
            });

            await _dbContext.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                paymentStatus = "Payment Successful",
                subscriptionStatus = "Subscription Activated",
                mandateSetupStatus = mandateStatus,
                orderReferenceId = intent.OrderReferenceId,
                transactionId = txnId,
                subscription = new
                {
                    id = newSubId,
                    planName = plan.PlanName,
                    billingFrequency = intent.BillingFrequency,
                    startDate = nowUtc,
                    expiryDate = expiryUtc,
                    nextRenewalDate = intent.EnableAutoRenewal ? (DateTime?)expiryUtc : null,
                    autoRenewalEnabled = intent.EnableAutoRenewal,
                    amountPaid = intent.FinalPayableAmount,
                    gstAmount = intent.GstAmount
                },
                message = $"Payment successful! '{plan.PlanName}' is now active on your dashboard."
            });
        }

        [HttpGet("manage")]
        public async Task<IActionResult> GetSubscriptionManagement()
        {
            var user = await ResolveCurrentUserAsync();
            if (user == null) return Unauthorized(new { success = false, message = "User session invalid." });

            await EnsureCheckoutTablesAndColumnsAsync();

            var activeSub = await _dbContext.UserSubscriptions
                .AsNoTracking()
                .Where(s => s.UserId == user.Id && s.Status == "Active" && s.ExpiryDate >= DateTime.UtcNow)
                .OrderByDescending(s => s.CreatedAt)
                .FirstOrDefaultAsync();

            Plan? currentPlan = activeSub != null
                ? await _dbContext.Plans.AsNoTracking().FirstOrDefaultAsync(p => p.Id == activeSub.PlanId)
                : null;

            bool autoRenewEnabled = false;
            string mandateStatus = "Inactive";
            DateTime? nextRenewalDate = null;
            DateTime? cancelledAt = null;
            string billingFrequency = currentPlan != null
                ? NormalizeBillingFrequency(currentPlan.BillingPeriod, currentPlan.ValidityInDays)
                : "Monthly";

            if (activeSub != null)
            {
                var metaRows = await _dbContext.Database
                    .SqlQueryRaw<ActiveSubMetaRow>(
                        @"SELECT BillingFrequency, AutoRenewEnabled, MandateStatus, NextRenewalDate, CancelledAt
                          FROM dbo.UserSubscriptions WHERE Id = {0}",
                        activeSub.Id)
                    .ToListAsync();

                var meta = metaRows.FirstOrDefault();
                if (meta != null)
                {
                    billingFrequency = string.IsNullOrWhiteSpace(meta.BillingFrequency) ? billingFrequency : meta.BillingFrequency;
                    autoRenewEnabled = meta.AutoRenewEnabled;
                    mandateStatus = string.IsNullOrWhiteSpace(meta.MandateStatus) ? "Inactive" : meta.MandateStatus;
                    nextRenewalDate = meta.AutoRenewEnabled ? (meta.NextRenewalDate ?? activeSub.ExpiryDate) : null;
                    cancelledAt = meta.CancelledAt;
                }
            }

            var paymentHistory = await _dbContext.SubscriptionPaymentTransactions
                .AsNoTracking()
                .Where(t => t.UserId == user.Id)
                .OrderByDescending(t => t.CreatedAt)
                .Select(t => new
                {
                    t.Id,
                    t.TransactionId,
                    t.OrderReferenceId,
                    t.PlanName,
                    t.BillingFrequency,
                    t.BaseAmount,
                    t.GstAmount,
                    t.AmountPaid,
                    t.PaymentMethod,
                    t.MaskedPaymentMethod,
                    t.PaymentStatus,
                    t.MandateStatus,
                    t.Remarks,
                    t.CreatedAt
                })
                .ToListAsync();

            var savedMethods = await _dbContext.SavedPaymentMethods
                .AsNoTracking()
                .Where(m => m.UserId == user.Id && m.IsActive)
                .OrderByDescending(m => m.IsDefault)
                .ThenByDescending(m => m.CreatedAt)
                .Select(m => new
                {
                    m.Id,
                    m.PaymentMethodType,
                    m.ProviderName,
                    m.Last4Digits,
                    m.MaskedIdentifier,
                    m.IsDefault
                })
                .ToListAsync();

            var availablePlans = await _dbContext.Plans
                .AsNoTracking()
                .Where(p => p.IsActive && p.PriceIncludingTax > 0)
                .OrderBy(p => p.PriceIncludingTax)
                .ToListAsync();

            var planCatalog = availablePlans.Select(p =>
            {
                var freq = NormalizeBillingFrequency(p.BillingPeriod, p.ValidityInDays);
                var calc = CalculateTaxBreakdown(p, freq);
                return new
                {
                    id = p.Id,
                    planName = p.PlanName,
                    billingFrequency = freq,
                    validityInDays = p.ValidityInDays,
                    baseAmount = calc.BaseAmount,
                    gstAmount = calc.GstAmount,
                    finalPayableAmount = calc.FinalPayableAmount,
                    isCurrentPlan = currentPlan != null && p.Id == currentPlan.Id
                };
            }).ToList();

            return Ok(new
            {
                success = true,
                currentSubscription = activeSub != null ? new
                {
                    subscriptionId = activeSub.Id,
                    planId = activeSub.PlanId,
                    planName = currentPlan?.PlanName ?? "Subscription Plan",
                    billingFrequency,
                    startDate = activeSub.StartDate,
                    expiryDate = activeSub.ExpiryDate,
                    nextRenewalDate,
                    autoRenewalEnabled = autoRenewEnabled,
                    mandateStatus,
                    cancelledAt,
                    amountPaid = activeSub.AmountPaid,
                    status = activeSub.Status
                } : null,
                savedPaymentMethods = savedMethods,
                availablePlans = planCatalog,
                paymentHistory
            });
        }

        [HttpPost("auto-renewal")]
        public async Task<IActionResult> UpdateAutoRenewal([FromBody] ToggleAutoRenewalDto dto)
        {
            if (dto == null)
                return BadRequest(new { success = false, message = "Invalid request payload." });

            if (dto.EnableAutoRenewal && !dto.RecurringConsentAccepted)
                return BadRequest(new
                {
                    success = false,
                    message = "Please confirm explicit recurring payment authorization to enable auto-renewal."
                });

            var user = await ResolveCurrentUserAsync();
            if (user == null) return Unauthorized(new { success = false, message = "User session invalid." });

            await EnsureCheckoutTablesAndColumnsAsync();

            var activeSub = await _dbContext.UserSubscriptions
                .FirstOrDefaultAsync(s => s.UserId == user.Id && s.Status == "Active" && s.ExpiryDate >= DateTime.UtcNow);

            if (activeSub == null)
                return NotFound(new { success = false, message = "No active subscription found to update auto-renewal." });

            DateTime? nextRenewal = dto.EnableAutoRenewal ? activeSub.ExpiryDate : null;
            DateTime? cancelDate = dto.EnableAutoRenewal ? null : DateTime.UtcNow;
            string newMandateStatus = dto.EnableAutoRenewal ? "Active" : "Cancelled";

            await _dbContext.Database.ExecuteSqlRawAsync(
                @"UPDATE dbo.UserSubscriptions
                  SET AutoRenewEnabled = {0},
                      MandateStatus = {1},
                      NextRenewalDate = {2},
                      CancelledAt = {3}
                  WHERE Id = {4}",
                dto.EnableAutoRenewal ? 1 : 0,
                newMandateStatus,
                nextRenewal.HasValue ? (object)nextRenewal.Value : DBNull.Value,
                cancelDate.HasValue ? (object)cancelDate.Value : DBNull.Value,
                activeSub.Id);

            return Ok(new
            {
                success = true,
                autoRenewalEnabled = dto.EnableAutoRenewal,
                mandateStatus = newMandateStatus,
                nextRenewalDate = nextRenewal,
                message = dto.EnableAutoRenewal
                    ? "Automatic renewal / auto-debit has been enabled."
                    : "Automatic renewal has been cancelled. Your current active period remains valid until expiry."
            });
        }

        [HttpPost("change-plan")]
        public async Task<IActionResult> ChangePlan([FromBody] ChangeSubscriptionPlanDto dto)
        {
            if (dto == null || dto.NewPlanId == Guid.Empty)
                return BadRequest(new { success = false, message = "Valid NewPlanId is required." });

            var user = await ResolveCurrentUserAsync();
            if (user == null) return Unauthorized(new { success = false, message = "User session invalid." });

            await EnsureCheckoutTablesAndColumnsAsync();

            var newPlan = await _dbContext.Plans
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.Id == dto.NewPlanId && p.IsActive);

            if (newPlan == null)
                return NotFound(new { success = false, message = "Target subscription plan not found." });

            string freq = NormalizeBillingFrequency(newPlan.BillingPeriod, newPlan.ValidityInDays);
            int days = newPlan.ValidityInDays > 0 ? newPlan.ValidityInDays : (freq == "Annually" ? 365 : 30);
            var calc = CalculateTaxBreakdown(newPlan, freq);

            bool autoRenew = dto.EnableAutoRenewal ?? false;
            DateTime nowUtc = DateTime.UtcNow;
            DateTime renewalDate = nowUtc.AddDays(days);
            string orderRef = $"RX-CHG-{nowUtc:yyyyMMddHHmmss}-{Guid.NewGuid().ToString("N")[..6].ToUpper()}";

            _dbContext.SubscriptionOrderIntents.Add(new SubscriptionOrderIntent
            {
                Id = Guid.NewGuid(),
                OrderReferenceId = orderRef,
                UserId = user.Id,
                PlanId = newPlan.Id,
                PlanName = newPlan.PlanName,
                BillingFrequency = freq,
                ValidityInDays = days,
                BaseAmount = calc.BaseAmount,
                GstPercentage = calc.GstPercentage,
                GstAmount = calc.GstAmount,
                FinalPayableAmount = calc.FinalPayableAmount,
                SelectedPaymentMethod = "Card",
                SavePaymentMethod = false,
                EnableAutoRenewal = autoRenew,
                RecurringConsentAccepted = autoRenew,
                TermsAccepted = true,
                Status = "ReviewPending",
                PreviewStartDate = nowUtc,
                PreviewNextRenewalDate = renewalDate,
                CreatedAt = nowUtc
            });

            await _dbContext.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                orderReferenceId = orderRef,
                review = new
                {
                    orderReferenceId = orderRef,
                    selectedPlanId = newPlan.Id,
                    selectedPlanName = newPlan.PlanName,
                    subscriptionDuration = $"{days} Days",
                    billingFrequency = freq,
                    baseAmount = calc.BaseAmount,
                    gstPercentage = calc.GstPercentage,
                    gstAmount = calc.GstAmount,
                    finalPayableAmount = calc.FinalPayableAmount,
                    autoRenewalEnabled = autoRenew,
                    nextRenewalDate = renewalDate
                },
                message = $"Switched review to '{newPlan.PlanName}'. Please confirm payment to complete plan change."
            });
        }

        private class ActiveSubMetaRow
        {
            public string? BillingFrequency { get; set; }
            public bool AutoRenewEnabled { get; set; }
            public string? MandateStatus { get; set; }
            public DateTime? NextRenewalDate { get; set; }
            public DateTime? CancelledAt { get; set; }
        }
    }
}