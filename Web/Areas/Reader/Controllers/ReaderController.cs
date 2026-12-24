using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Domain.Entities;
using BookPublishingSystem.Infrastructure.Services;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PdfSharpCore.Drawing;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.IO;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Web.Areas.Reader.Controllers
{
    [Area("Reader")]
    [Route("Reader")]
    public class ReaderController : Controller
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly IWebHostEnvironment _environment;
        private readonly IBookContentService _bookContentService;
        private static volatile bool _remedyTableEnsured = false;
        private static readonly System.Threading.SemaphoreSlim _remedyTableLock = new System.Threading.SemaphoreSlim(1, 1);

        public ReaderController(ApplicationDbContext dbContext, UserManager<ApplicationUser> userManager, SignInManager<ApplicationUser> signInManager, IWebHostEnvironment environment, IBookContentService bookContentService)
        {
            _dbContext = dbContext;
            _userManager = userManager;
            _signInManager = signInManager;
            _environment = environment;
            _bookContentService = bookContentService;
        }

        private async Task EnsureSnapshotTableAsync()
        {
            const string sql = @"
                IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchasedBundleSnapshots')
                BEGIN
                    CREATE TABLE PurchasedBundleSnapshots (
                        Id UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
                        TransactionId NVARCHAR(150) NOT NULL,
                        UserId NVARCHAR(450) NOT NULL,
                        BundleName NVARCHAR(250) NOT NULL,
                        BookId UNIQUEIDENTIFIER NOT NULL,
                        LockedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                    );
                    CREATE INDEX IX_PurchasedBundleSnapshots_TxnId ON PurchasedBundleSnapshots(TransactionId);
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
        }

        private class BookSnapshotMetaRow
        {
            public string TransactionId { get; set; } = "";
            public Guid BookId { get; set; }
            public string ItemName { get; set; } = "";
            public string AuthorName { get; set; } = "";
            public string CoverImage { get; set; } = "";
            public string CategoryCode { get; set; } = "";
            public int NoOfPages { get; set; }
        }
        

        private static DateTime ParseValidTill(string? planType, DateTime startDate)
        {
            if (!string.IsNullOrWhiteSpace(planType) && planType.Contains("|ValidTill:"))
            {
                var parts = planType.Split("|ValidTill:");
                if (parts.Length == 2 && DateTime.TryParse(parts[1], null, DateTimeStyles.RoundtripKind, out var parsedDate))
                {
                    return parsedDate;
                }
            }
            return startDate.AddDays(365);
        }

        [HttpGet("Watch")]
        public IActionResult Watch()
        {
            return View();
        }
        [HttpGet("profile-status")]
        public async Task<IActionResult> GetProfileStatus([FromQuery] string? userId = null)
        {
            ApplicationUser? currentUser = await _userManager.GetUserAsync(User);
            if (currentUser == null) return Unauthorized(new { message = "User session invalid." });

            ApplicationUser? user = currentUser;
            bool isAdminViewing = false;

            if (!string.IsNullOrWhiteSpace(userId))
            {
                var userRoles = await _userManager.GetRolesAsync(currentUser);
                bool isAdmin = User.IsInRole("Admin") ||
                               userRoles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase));

                if (isAdmin && !string.Equals(userId.Trim(), currentUser.Id, StringComparison.OrdinalIgnoreCase))
                {
                    var target = await _userManager.FindByIdAsync(userId.Trim());
                    if (target == null) return NotFound(new { message = "Target user not found." });
                    user = target;
                    isAdminViewing = true;
                }
            }

            var customer = await _dbContext.Customers
                .Where(c => c.UserId == user.Id)
                .OrderBy(c => c.TransactionId == "INIT-PROFILE" || c.TransactionId == "REGISTER-INIT" ? 0 : 1)
                .FirstOrDefaultAsync();

            var parsedInterests = new List<string>();
            if (!string.IsNullOrWhiteSpace(user.AreasOfInterest))
            {
                try
                {
                    parsedInterests = System.Text.Json.JsonSerializer.Deserialize<List<string>>(user.AreasOfInterest) ?? new List<string>();
                }
                catch
                {
                    parsedInterests = user.AreasOfInterest
                        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                        .ToList();
                }
            }

            var resolvedMobile = !string.IsNullOrWhiteSpace(user.MobileNumber)
                ? user.MobileNumber
                : (!string.IsNullOrWhiteSpace(user.PhoneNumber)
                    ? user.PhoneNumber
                    : ((customer?.MobileNo == "N/A" ? "" : customer?.MobileNo) ?? string.Empty));

            var resolvedFullName = !string.IsNullOrWhiteSpace(user.FullName)
                ? user.FullName
                : (customer?.CustName ?? string.Empty);

            var resolvedCategory = !string.IsNullOrWhiteSpace(user.UserCategory)
                ? user.UserCategory
                : (!string.IsNullOrWhiteSpace(customer?.Landmark) ? customer!.Landmark : "Homeopathy Student");

            bool hasSubmittedInitialProfile =
                user.ProfileCompletedAt.HasValue ||
                !string.IsNullOrWhiteSpace(user.Qualification) ||
                !string.IsNullOrWhiteSpace(user.InstitutionName) ||
                parsedInterests.Count > 0 ||
                !string.IsNullOrWhiteSpace(resolvedMobile);

            var allCatalogBooks = await _dbContext.Books
                .Include(b => b.AuthorMaster)
                .OrderBy(b => b.ItemName)
                .Select(b => new
                {
                    id = b.Id,
                    bookId = b.Id,
                    itemName = b.ItemName,
                    authorName = b.AuthorMaster != null ? b.AuthorMaster.AuthorName : "B. Jain Author",
                    categoryCode = b.CategoryCode ?? "HOMEO",
                    coverImage = b.CoverImagePath ?? "/images/default-cover.png",
                    pages = b.NoOfPages,
                    price = b.Price,
                    isFree = b.Price <= 0
                })
                .ToListAsync();

            var freeBooks = allCatalogBooks.Where(b => b.isFree).Take(6).ToList();
            if (!freeBooks.Any())
            {
                freeBooks = allCatalogBooks.Take(2).ToList();
            }

            return Ok(new
            {
                hasProfile = hasSubmittedInitialProfile,
                requiresProfileForm = !hasSubmittedInitialProfile,
                isAdminViewing = isAdminViewing,
                userId = user.Id,
                email = user.Email ?? string.Empty,
                fullName = resolvedFullName,
                mobileNumber = resolvedMobile,
                mobileNo = resolvedMobile,
                userCategory = resolvedCategory,
                qualification = user.Qualification ?? string.Empty,
                institutionName = user.InstitutionName ?? string.Empty,
                areasOfInterest = parsedInterests,
                freeBooks = freeBooks,
                homeLibraryBooks = allCatalogBooks,
                profile = new
                {
                    id = customer?.Id,
                    custId = customer?.CustId ?? string.Empty,
                    custName = resolvedFullName,
                    fullName = resolvedFullName,
                    mobileNo = resolvedMobile,
                    mobileNumber = resolvedMobile,
                    emailId = user.Email ?? customer?.EmailId ?? string.Empty,
                    userCategory = resolvedCategory,
                    qualification = user.Qualification ?? string.Empty,
                    institutionName = user.InstitutionName ?? string.Empty,
                    areasOfInterest = parsedInterests,
                    address1 = (customer?.Address1 == "Pending Profile Update" || customer?.Address1 == "Optional Profile Pending")
                        ? ""
                        : (customer?.Address1 ?? string.Empty),
                    address2 = customer?.Address2 ?? string.Empty,
                    country = user.Country ?? customer?.Country ?? "India",
                    state = customer?.State == "N/A" ? "" : (customer?.State ?? string.Empty),
                    postalCode = customer?.PostalCode == "000000" ? "" : (customer?.PostalCode ?? string.Empty),
                    landmark = customer?.Landmark ?? resolvedCategory,
                    userId = user.Id
                }
            });
        }


        [HttpGet("Profile")]
        public IActionResult Profile()
        {
            return View();
        }

        [HttpGet("api/my-purchases")]
        public async Task<IActionResult> GetMyPurchasesWithValidity([FromQuery] string? userId = null)
        {
            ApplicationUser? user = (!string.IsNullOrWhiteSpace(userId) && User.IsInRole("Admin"))
                ? await _userManager.FindByIdAsync(userId!)
                : await _userManager.GetUserAsync(User);

            if (user == null) return Unauthorized(new { message = "User session invalid." });

            await EnsureSnapshotTableAsync();

            var customerRecords = await _dbContext.Customers
                .Include(c => c.Book)
                    .ThenInclude(b => b!.AuthorMaster)
                .Where(c => c.UserId == user.Id && c.TransactionId != "INIT-PROFILE")
                .OrderByDescending(c => c.PurchasedAt)
                .ToListAsync();

            var allBooksMap = await _dbContext.Books
                .Include(b => b.AuthorMaster)
                .ToDictionaryAsync(b => b.Id);

            var royaltyBookIds = await _dbContext.VendorRoyaltyRules
                .Where(r => r.IsRoyaltyApplicable && (r.LiveStatus == null || r.LiveStatus == "" || r.LiveStatus == "Live" || r.LiveStatus == "Active"))
                .Select(r => r.BookId)
                .Distinct()
                .ToListAsync();
            var royaltySet = new HashSet<Guid>(royaltyBookIds);

            var allBundles = await _dbContext.Bundles
                .Include(b => b.BundleItems)
                    .ThenInclude(bi => bi.Book)
                        .ThenInclude(bk => bk!.AuthorMaster)
                .ToListAsync();

            var allFrozenMeta = await _dbContext.Database
                .SqlQueryRaw<BookSnapshotMetaRow>(
                    "SELECT TransactionId, BookId, ItemName, AuthorName, CoverImage, CategoryCode, NoOfPages FROM PurchasedBookMetadataSnapshots")
                .ToListAsync();

            var nowUtc = DateTime.UtcNow;
            var bundleRecords = customerRecords
                .Where(c => c.PlanType != null && c.PlanType.StartsWith("Bundle:"))
                .ToList();

            var bundlesResult = new List<object>();

            foreach (var br in bundleRecords)
            {
                string cleanBundleName = br.PlanType!.Split('|')[0].Replace("Bundle:", "").Trim();
                DateTime validTill = ParseValidTill(br.PlanType, br.PurchasedAt);
                int daysLeft = Math.Max(0, (int)Math.Ceiling((validTill - nowUtc).TotalDays));

                var lockedBookIds = await _dbContext.Database
                    .SqlQueryRaw<Guid>("SELECT BookId AS Value FROM PurchasedBundleSnapshots WHERE TransactionId = {0}", br.TransactionId)
                    .ToListAsync();

                if (!lockedBookIds.Any())
                {
                    var matchedBundle = allBundles.FirstOrDefault(b => b.BundleName.Equals(cleanBundleName, StringComparison.OrdinalIgnoreCase));
                    if (matchedBundle != null)
                    {
                        lockedBookIds = matchedBundle.BundleItems
                            .Where(i => i.Book != null)
                            .Select(i => i.BookId)
                            .Distinct()
                            .ToList();

                        foreach (var bId in lockedBookIds)
                        {
                            await _dbContext.Database.ExecuteSqlRawAsync(
                                "INSERT INTO PurchasedBundleSnapshots (Id, TransactionId, UserId, BundleName, BookId, LockedAt) VALUES ({0}, {1}, {2}, {3}, {4}, {5})",
                                Guid.NewGuid(), br.TransactionId, user.Id, cleanBundleName, bId, nowUtc);
                        }
                    }
                }

                var bundleBooksList = new List<object>();
                foreach (var id in lockedBookIds)
                {
                    var snap = allFrozenMeta.FirstOrDefault(m => m.TransactionId == br.TransactionId && m.BookId == id);
                    if (snap == null && allBooksMap.TryGetValue(id, out var bkToFreeze))
                    {
                        string aName = bkToFreeze.AuthorMaster != null ? bkToFreeze.AuthorMaster.AuthorName : "B. Jain Author";
                        string cImg = bkToFreeze.CoverImagePath ?? "/images/default-cover.png";
                        string cCode = bkToFreeze.CategoryCode ?? "HOMEO";

                        await _dbContext.Database.ExecuteSqlRawAsync(
                            @"INSERT INTO PurchasedBookMetadataSnapshots 
                              (Id, TransactionId, BookId, ItemName, AuthorName, CoverImage, CategoryCode, NoOfPages, PriceAtPurchase, LockedAt) 
                              VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6}, {7}, {8}, {9})",
                            Guid.NewGuid(), br.TransactionId, bkToFreeze.Id, bkToFreeze.ItemName, aName, cImg, cCode, bkToFreeze.NoOfPages, bkToFreeze.Price, nowUtc);

                        snap = new BookSnapshotMetaRow
                        {
                            TransactionId = br.TransactionId!,
                            BookId = bkToFreeze.Id,
                            ItemName = bkToFreeze.ItemName,
                            AuthorName = aName,
                            CoverImage = cImg,
                            CategoryCode = cCode,
                            NoOfPages = bkToFreeze.NoOfPages
                        };
                        allFrozenMeta.Add(snap);
                    }

                    if (snap != null)
                    {
                        bundleBooksList.Add(new
                        {
                            bookId = snap.BookId,
                            itemName = snap.ItemName,
                            authorName = snap.AuthorName,
                            coverImage = snap.CoverImage,
                            pages = snap.NoOfPages,
                            isRoyalty = royaltySet.Contains(snap.BookId)
                        });
                    }
                }

                bundlesResult.Add(new
                {
                    transactionId = br.TransactionId,
                    bundleName = cleanBundleName,
                    amountPaid = br.AmountPaid,
                    purchasedDate = br.PurchasedAt,
                    validFrom = br.PurchasedAt,
                    validTill = validTill,
                    isExpired = validTill < nowUtc,
                    remainingDays = daysLeft,
                    books = bundleBooksList
                });
            }

            var singleBooks = new List<object>();
            foreach (var sr in customerRecords.Where(c => c.PlanType != null && c.PlanType.StartsWith("SingleBook") && c.Book != null))
            {
                DateTime validTill = ParseValidTill(sr.PlanType, sr.PurchasedAt);
                int daysLeft = Math.Max(0, (int)Math.Ceiling((validTill - nowUtc).TotalDays));

                var snap = allFrozenMeta.FirstOrDefault(m => m.TransactionId == sr.TransactionId && m.BookId == sr.BookId);
                if (snap == null)
                {
                    string aName = sr.Book!.AuthorMaster != null ? sr.Book.AuthorMaster.AuthorName : "B. Jain Author";
                    string cImg = sr.Book.CoverImagePath ?? "/images/default-cover.png";
                    string cCode = sr.Book.CategoryCode ?? "HOMEO";

                    await _dbContext.Database.ExecuteSqlRawAsync(
                        @"INSERT INTO PurchasedBookMetadataSnapshots 
                          (Id, TransactionId, BookId, ItemName, AuthorName, CoverImage, CategoryCode, NoOfPages, PriceAtPurchase, LockedAt) 
                          VALUES ({0}, {1}, {2}, {3}, {4}, {5}, {6}, {7}, {8}, {9})",
                        Guid.NewGuid(), sr.TransactionId, sr.BookId, sr.Book.ItemName, aName, cImg, cCode, sr.Book.NoOfPages, sr.AmountPaid, nowUtc);

                    snap = new BookSnapshotMetaRow
                    {
                        TransactionId = sr.TransactionId!,
                        BookId = sr.BookId,
                        ItemName = sr.Book.ItemName,
                        AuthorName = aName,
                        CoverImage = cImg,
                        CategoryCode = cCode,
                        NoOfPages = sr.Book.NoOfPages
                    };
                    allFrozenMeta.Add(snap);
                }

                singleBooks.Add(new
                {
                    transactionId = sr.TransactionId,
                    bookId = snap.BookId,
                    itemName = snap.ItemName,
                    authorName = snap.AuthorName,
                    categoryCode = snap.CategoryCode,
                    coverImage = snap.CoverImage,
                    pages = snap.NoOfPages,
                    isRoyalty = royaltySet.Contains(snap.BookId),
                    amountPaid = sr.AmountPaid,
                    validFrom = sr.PurchasedAt,
                    validTill = validTill,
                    isExpired = validTill < nowUtc,
                    remainingDays = daysLeft
                });
            }

            return Ok(new { bundles = bundlesResult, singleBooks });
        }

        [HttpPost("upsert-profile")]
        [HttpPost("/api/reader/upsert-profile")]
        public async Task<IActionResult> UpsertProfile([FromBody] UpsertCustomerProfileDto dto)
        {
            var currentUser = await _userManager.GetUserAsync(User);
            if (currentUser == null) return Unauthorized(new { message = "User session invalid." });
            if (dto == null) return BadRequest(new { message = "Invalid profile data." });

            string? requestedUserId = GetDtoString(dto, "UserId", "userId");
            string? requestedEmail = GetDtoString(dto, "EmailId", "emailId", "Email", "email");

            ApplicationUser? user = currentUser;
            var userRoles = await _userManager.GetRolesAsync(currentUser);
            bool isAdmin = User.IsInRole("Admin") ||
                           userRoles.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase));

            if (isAdmin)
            {
                if (!string.IsNullOrWhiteSpace(requestedUserId) &&
                    !string.Equals(requestedUserId, currentUser.Id, StringComparison.OrdinalIgnoreCase))
                {
                    var targetById = await _userManager.FindByIdAsync(requestedUserId);
                    if (targetById != null) user = targetById;
                }
                else if (!string.IsNullOrWhiteSpace(requestedEmail) &&
                         !string.Equals(requestedEmail, currentUser.Email, StringComparison.OrdinalIgnoreCase))
                {
                    var targetByEmail = await _userManager.FindByEmailAsync(requestedEmail);
                    if (targetByEmail != null) user = targetByEmail;
                }
            }

            string cleanName = string.IsNullOrWhiteSpace(dto.CustName)
                ? (user.FullName ?? user.Email ?? "Reader")
                : dto.CustName.Trim();

            string cleanCountry = string.IsNullOrWhiteSpace(dto.Country)
                ? (user.Country ?? "India")
                : dto.Country.Trim();

            string? rawMobileFromDto = !string.IsNullOrWhiteSpace(dto.MobileNo)
                ? dto.MobileNo
                : GetDtoString(dto, "MobileNumber", "mobileNumber", "PhoneNumber", "phoneNumber");

            string? cleanMobile = string.IsNullOrWhiteSpace(rawMobileFromDto)
                ? null
                : rawMobileFromDto.Trim();

            string? qualification = GetDtoString(dto, "Qualification", "qualification");
            string? institutionName = GetDtoString(
                dto,
                "InstitutionName",
                "institutionName",
                "CollegeName",
                "collegeName",
                "UniversityName",
                "universityName"
            );
            string? userCategory = GetDtoString(dto, "UserCategory", "userCategory", "Category", "category");
            List<string>? areasOfInterest = GetDtoStringList(dto, "AreasOfInterest", "areasOfInterest");

            user.FullName = cleanName;
            user.Country = cleanCountry;
            if (cleanMobile != null)
            {
                user.MobileNumber = cleanMobile;
                user.PhoneNumber = cleanMobile;
            }
            if (!string.IsNullOrWhiteSpace(userCategory))
            {
                user.UserCategory = userCategory;
            }
            if (qualification != null)
            {
                user.Qualification = qualification;
            }
            if (institutionName != null)
            {
                user.InstitutionName = institutionName;
            }
            if (areasOfInterest != null)
            {
                user.AreasOfInterest = areasOfInterest.Count > 0
                    ? System.Text.Json.JsonSerializer.Serialize(areasOfInterest)
                    : null;
            }
            user.ProfileCompletedAt = DateTime.UtcNow;

            var userUpdateRes = await _userManager.UpdateAsync(user);
            if (!userUpdateRes.Succeeded)
            {
                var errs = string.Join(", ", userUpdateRes.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = errs });
            }

            var customer = await _dbContext.Customers
                .Where(c => c.UserId == user.Id)
                .OrderBy(c => c.TransactionId == "INIT-PROFILE" || c.TransactionId == "REGISTER-INIT" ? 0 : 1)
                .FirstOrDefaultAsync();

            if (customer == null)
            {
                var defaultBook = await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync();
                if (defaultBook != null)
                {
                    customer = new Customer
                    {
                        Id = Guid.NewGuid(),
                        CustId = "CUST-" + DateTime.UtcNow.Ticks.ToString().Substring(10),
                        CustName = cleanName,
                        MobileNo = cleanMobile ?? "N/A",
                        EmailId = user.Email ?? "reader@bjainrx.com",
                        Address1 = string.IsNullOrWhiteSpace(dto.Address1) ? "Optional Profile Pending" : dto.Address1.Trim(),
                        Address2 = dto.Address2?.Trim() ?? string.Empty,
                        Country = cleanCountry,
                        State = string.IsNullOrWhiteSpace(dto.State) ? "N/A" : dto.State.Trim(),
                        PostalCode = string.IsNullOrWhiteSpace(dto.PostalCode) ? "000000" : dto.PostalCode.Trim(),
                        Landmark = !string.IsNullOrWhiteSpace(userCategory) ? userCategory! : (dto.Landmark?.Trim() ?? string.Empty),
                        UserId = user.Id,
                        BookId = defaultBook.Id,
                        PlanType = "ProfileOnly",
                        AmountPaid = 0,
                        TransactionId = "INIT-PROFILE",
                        PurchasedAt = DateTime.UtcNow,
                        CreatedAt = DateTime.UtcNow
                    };
                    _dbContext.Customers.Add(customer);
                    await _dbContext.SaveChangesAsync();
                }
            }
            else
            {
                customer.CustName = cleanName;
                if (cleanMobile != null) customer.MobileNo = cleanMobile;
                if (!string.IsNullOrWhiteSpace(dto.Address1)) customer.Address1 = dto.Address1.Trim();
                if (dto.Address2 != null) customer.Address2 = dto.Address2.Trim();
                customer.Country = cleanCountry;
                if (!string.IsNullOrWhiteSpace(dto.State)) customer.State = dto.State.Trim();
                if (!string.IsNullOrWhiteSpace(dto.PostalCode)) customer.PostalCode = dto.PostalCode.Trim();
                if (!string.IsNullOrWhiteSpace(userCategory)) customer.Landmark = userCategory!;
                else if (dto.Landmark != null) customer.Landmark = dto.Landmark.Trim();

                _dbContext.Customers.Update(customer);
                await _dbContext.SaveChangesAsync();
            }

            var finalInterests = new List<string>();
            if (!string.IsNullOrWhiteSpace(user.AreasOfInterest))
            {
                try
                {
                    finalInterests = System.Text.Json.JsonSerializer.Deserialize<List<string>>(user.AreasOfInterest) ?? new List<string>();
                }
                catch
                {
                    finalInterests = user.AreasOfInterest
                        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                        .ToList();
                }
            }

            return Ok(new
            {
                success = true,
                hasProfile = true,
                requiresProfileForm = false,
                userId = user.Id,
                message = "Profile details saved successfully!",
                qualification = user.Qualification ?? string.Empty,
                institutionName = user.InstitutionName ?? string.Empty,
                areasOfInterest = finalInterests,
                profile = customer != null ? new CustomerDto
                {
                    Id = customer.Id,
                    CustId = customer.CustId,
                    CustName = customer.CustName,
                    MobileNo = customer.MobileNo,
                    EmailId = customer.EmailId,
                    Address1 = customer.Address1,
                    Address2 = customer.Address2,
                    Country = customer.Country,
                    State = customer.State,
                    PostalCode = customer.PostalCode,
                    Landmark = customer.Landmark,
                    UserId = customer.UserId
                } : null
            });
        }



        // GET: /Reader/stream-book/{bookId}
        [HttpGet("stream-book/{bookId:guid}")]
        [Authorize]
        public async Task<IActionResult> StreamBook(Guid bookId)
        {
            var book = await _dbContext.Books.FirstOrDefaultAsync(b => b.Id == bookId);
            if (book == null)
            {
                return NotFound(new { message = "Book record not found in database." });
            }

            var user = await _userManager.GetUserAsync(User);
            if (user != null)
            {
                var initProfile = await _dbContext.Customers
                    .FirstOrDefaultAsync(c => c.UserId == user.Id && c.TransactionId == "INIT-PROFILE");
                if (initProfile != null)
                {
                    initProfile.BookId = bookId;
                    _dbContext.Customers.Update(initProfile);
                    await _dbContext.SaveChangesAsync();
                }
            }

            var alphaSegments = await _dbContext.BookSegmentsAlpha.Where(s => s.BookId == bookId).ToListAsync();
            var betaSegments = await _dbContext.BookSegmentsBeta.Where(s => s.BookId == bookId).ToListAsync();
            var gammaSegments = await _dbContext.BookSegmentsGamma.Where(s => s.BookId == bookId).ToListAsync();

            var combinedList = new List<SegmentNode>();
            combinedList.AddRange(alphaSegments.Select(a => new SegmentNode { Id = a.Id, ParentId = a.ParentChunkId, Path = a.StorageRelativePath }));
            combinedList.AddRange(betaSegments.Select(b => new SegmentNode { Id = b.Id, ParentId = b.ParentChunkId, Path = b.StorageRelativePath }));
            combinedList.AddRange(gammaSegments.Select(g => new SegmentNode { Id = g.Id, ParentId = g.ParentChunkId, Path = g.StorageRelativePath }));

            if (!combinedList.Any())
            {
                string uploadsFolder = Path.Combine(_environment.WebRootPath, "uploads", "books");
                string physicalFilePath = Path.Combine(uploadsFolder, $"{bookId}.pdf");

                if (System.IO.File.Exists(physicalFilePath))
                {
                    byte[] fileBytes = await System.IO.File.ReadAllBytesAsync(physicalFilePath);
                    return File(fileBytes, "application/pdf");
                }

                using (MemoryStream ms = new MemoryStream())
                {
                    PdfDocument tempDoc = new PdfDocument();
                    PdfPage page = tempDoc.AddPage();
                    XGraphics gfx = XGraphics.FromPdfPage(page);

                    XFont titleFont = new XFont("Arial", 16, XFontStyle.Bold);
                    XFont bodyFont = new XFont("Arial", 11, XFontStyle.Regular);

                    gfx.DrawString("B. Jain Group eBook Reader", titleFont, XBrushes.Navy, new XPoint(40, 50));
                    gfx.DrawString("Protected Reader Mode Active", titleFont, XBrushes.DarkRed, new XPoint(40, 90));
                    gfx.DrawString("Price: Rs. " + book.Price, bodyFont, XBrushes.Black, new XPoint(40, 130));
                    gfx.DrawString("Is book ke DRM Segments update process me hain. Reader mode active hai.", bodyFont, XBrushes.DarkGray, new XPoint(40, 170));

                    tempDoc.Save(ms, false);
                    return File(ms.ToArray(), "application/pdf");
                }
            }

            var orderedSegments = new List<SegmentNode>();
            var current = combinedList.FirstOrDefault(s => s.ParentId == null);

            while (current != null)
            {
                orderedSegments.Add(current);
                current = combinedList.FirstOrDefault(s => s.ParentId == current.Id);
            }

            var openedDocuments = new List<PdfDocument>();
            try
            {
                using (PdfDocument outputDocument = new PdfDocument())
                {
                    foreach (var seg in orderedSegments)
                    {
                        string physicalPath = Path.Combine(_environment.ContentRootPath, seg.Path);
                        if (System.IO.File.Exists(physicalPath))
                        {
                            PdfDocument inputChunk = PdfReader.Open(physicalPath, PdfDocumentOpenMode.Import);
                            openedDocuments.Add(inputChunk);

                            for (int pageIdx = 0; pageIdx < inputChunk.PageCount; pageIdx++)
                            {
                                outputDocument.AddPage(inputChunk.Pages[pageIdx]);
                            }
                        }
                    }

                    MemoryStream stream = new MemoryStream();
                    outputDocument.Save(stream, false);
                    stream.Position = 0;

                    return File(stream, "application/pdf");
                }
            }
            finally
            {
                foreach (var doc in openedDocuments) doc.Dispose();
            }
        }

        [HttpPost("api/save-progress")]
        [HttpPost("/api/reader/save-progress")]
        public async Task<IActionResult> SaveProgress([FromBody] ReadingProgressDto dto)
        {
            var user = await _userManager.GetUserAsync(User);
            string? userId = user?.Id ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

            if (string.IsNullOrEmpty(userId))
                return Unauthorized(new { message = "User identity missing." });

            if (dto == null || dto.BookId == Guid.Empty)
                return BadRequest(new { message = "Invalid Book ID provided." });

            // 1. Check karein ki User aur Book dono database mein exist karte hain ya nahi (Foreign Key crash se bachne ke liye)
            var userExists = await _dbContext.Users.AnyAsync(u => u.Id == userId);
            var bookEntity = await _dbContext.Books.FirstOrDefaultAsync(b => b.Id == dto.BookId);

            if (!userExists || bookEntity == null)
            {
                return Ok(new
                {
                    success = false,
                    message = "Skipped saving progress: User or Book record not found in database."
                });
            }

            int resolvedTotalPages = dto.TotalPages > 0
                ? dto.TotalPages
                : (bookEntity.NoOfPages > 0 ? bookEntity.NoOfPages : 1);

            int safePage = Math.Max(1, Math.Min(dto.LastReadPage > 0 ? dto.LastReadPage : 1, resolvedTotalPages));

            try
            {
                var progress = await _dbContext.UserReadingProgress
                    .FirstOrDefaultAsync(p => p.UserId == userId && p.BookId == dto.BookId);

                if (progress == null)
                {
                    progress = new UserReadingProgress
                    {
                        Id = Guid.NewGuid(),
                        UserId = userId,
                        BookId = dto.BookId,
                        LastReadPage = safePage,
                        TotalPages = resolvedTotalPages,
                        LastReadAt = DateTime.UtcNow
                    };
                    _dbContext.UserReadingProgress.Add(progress);
                }
                else
                {
                    progress.LastReadPage = safePage;
                    progress.TotalPages = resolvedTotalPages;
                    progress.LastReadAt = DateTime.UtcNow;
                }

                await _dbContext.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                
                _dbContext.ChangeTracker.Clear();
            }

            int pct = resolvedTotalPages > 0
                ? Math.Min(100, (int)Math.Round((double)safePage / resolvedTotalPages * 100))
                : 0;

            return Ok(new
            {
                success = true,
                lastReadPage = safePage,
                totalPages = resolvedTotalPages,
                progressPercentage = pct,
                message = "Reading progress saved to My Library."
            });
        }

       
        [HttpGet("api/my-library")]
        [HttpGet("/api/reader/my-library")]
        public async Task<IActionResult> GetMyLibrary([FromQuery] string? userId = null)
        {
            ApplicationUser? user = (!string.IsNullOrWhiteSpace(userId) && User.IsInRole("Admin"))
                ? await _userManager.FindByIdAsync(userId!)
                : await _userManager.GetUserAsync(User);

            if (user == null) return Unauthorized(new { message = "User session invalid." });

            var library = await _dbContext.UserReadingProgress
                .Where(p => p.UserId == user.Id)
                .OrderByDescending(p => p.LastReadAt)
                .Select(p => new
                {
                    bookId = p.BookId,
                    itemName = p.Book != null ? p.Book.ItemName : "eBook Document",
                    authorName = p.Book != null && p.Book.AuthorMaster != null ? p.Book.AuthorMaster.AuthorName : "B. Jain Author",
                    categoryCode = p.Book != null ? p.Book.CategoryCode : "HOMEO",
                    coverImage = p.Book != null ? p.Book.CoverImagePath : "/images/default-cover.png",
                    lastReadPage = p.LastReadPage,
                    totalPages = p.TotalPages,
                    progressPercentage = p.TotalPages > 0 ? (int)((double)p.LastReadPage / p.TotalPages * 100) : 0,
                    lastReadAt = p.LastReadAt
                })
                .ToListAsync();

            return Ok(library);
        }

        // POST: /Reader/logout
        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            var user = await _userManager.GetUserAsync(User);
            if (user != null)
            {
                var customerRecords = await _dbContext.Customers
                    .Where(c => c.UserId == user.Id)
                    .ToListAsync();

                if (customerRecords.Any())
                {
                    _dbContext.Customers.RemoveRange(customerRecords);
                }

                var activeSessions = await _dbContext.UserSessions
                    .Where(s => s.UserId == user.Id && s.IsActive)
                    .ToListAsync();

                foreach (var session in activeSessions)
                {
                    session.IsActive = false;
                }

                await _dbContext.SaveChangesAsync();
            }
            await _signInManager.SignOutAsync();

            return Ok(new { success = true, message = "Logged out and customer profile data cleared." });
        }

        private static string? GetDtoString(object obj, params string[] names)
        {
            var props = obj.GetType().GetProperties();
            foreach (var name in names)
            {
                var prop = props.FirstOrDefault(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase));
                var val = prop?.GetValue(obj)?.ToString()?.Trim();
                if (!string.IsNullOrWhiteSpace(val))
                    return val;
            }
            return null;
        }

        private static List<string>? GetDtoStringList(object obj, params string[] names)
        {
            var props = obj.GetType().GetProperties();
            foreach (var name in names)
            {
                var prop = props.FirstOrDefault(p => string.Equals(p.Name, name, StringComparison.OrdinalIgnoreCase));
                var raw = prop?.GetValue(obj);
                if (raw is IEnumerable<string> strList)
                {
                    return strList
                        .Where(x => !string.IsNullOrWhiteSpace(x))
                        .Select(x => x.Trim())
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .ToList();
                }
                if (raw is IEnumerable<object> objList)
                {
                    return objList
                        .Select(x => x?.ToString()?.Trim())
                        .Where(x => !string.IsNullOrWhiteSpace(x))
                        .Select(x => x!)
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .ToList();
                }
            }
            return null;
        }

        [HttpGet("api/book-chapters/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetBookChapters(string identifier)
        {
            if (string.IsNullOrWhiteSpace(identifier))
                return Ok(new { chapters = Array.Empty<object>() });

            string cleanId = Uri.UnescapeDataString(identifier).Trim();
            Book? book = null;

            if (Guid.TryParse(cleanId, out Guid parsedGuid))
            {
                book = await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == parsedGuid);
            }

            if (book == null)
            {
                book = await _dbContext.Books.AsNoTracking()
                    .FirstOrDefaultAsync(b => b.ItemNo.ToLower() == cleanId.ToLower());
            }

            if (book == null || string.IsNullOrWhiteSpace(book.Description))
                return Ok(new { chapters = Array.Empty<object>() });

            const string startMarker = "<!--CHAPTERS:";
            const string endMarker = "-->";

            int startIdx = book.Description.IndexOf(startMarker, StringComparison.Ordinal);
            if (startIdx < 0)
                return Ok(new { chapters = Array.Empty<object>() });

            int jsonStart = startIdx + startMarker.Length;
            int endIdx = book.Description.IndexOf(endMarker, jsonStart, StringComparison.Ordinal);
            if (endIdx <= jsonStart)
                return Ok(new { chapters = Array.Empty<object>() });

            string jsonPart = book.Description.Substring(jsonStart, endIdx - jsonStart).Trim();

            try
            {
                var chapters = System.Text.Json.JsonSerializer.Deserialize<List<ChapterItemDto>>(
                    jsonPart,
                    new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true }
                ) ?? new List<ChapterItemDto>();

                var normalized = chapters
     .Where(c => !string.IsNullOrWhiteSpace(c.Title) && c.StartPage > 0)
     .OrderBy(c => c.StartPage)
     .Select((c, idx) => new
     {
         chapterNumber = c.ChapterNumber > 0 ? c.ChapterNumber : (idx + 1),
         title = c.Title.Trim(),
         page = c.StartPage,
         endPage = c.EndPage > 0 ? c.EndPage : c.StartPage
     })
     .ToList();

                return Ok(new { chapters = normalized });
            }
            catch
            {
                return Ok(new { chapters = Array.Empty<object>() });
            }
        }

        public class ChapterItemDto
        {
            public int ChapterNumber { get; set; }
            public string Title { get; set; } = string.Empty;
            public int StartPage { get; set; }
            public int EndPage { get; set; }
        }
        [HttpGet("api/book-contents/{bookId:int}")]
        [HttpGet("api/book-contents/{bookId:guid}")]
        [HttpGet("api/book-contents/{bookId}")]
        [HttpGet("api/book-contents/{bookId}")]
        [HttpGet("api/book-contents/{bookId}")]
        public async Task<IActionResult> GetBookContents(
    string bookId,
    [FromServices] BookContentExtractionService extractionService,
    [FromQuery] string? type = null,
    [FromQuery] string? search = null,
    CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(bookId))
                return BadRequest(new { message = "Invalid bookId." });

            string cleanBookId = bookId.Trim();
            bool hasParsedGuid = Guid.TryParse(cleanBookId, out var parsedBookId);
            Guid effectiveBookId = hasParsedGuid ? parsedBookId : Guid.Empty;

            var contentRows = await GetBookContentItemsByKeyAsync(cleanBookId, effectiveBookId, ct);

            
            if (contentRows.Count == 0)
            {
                var book = await FindBookByKeyAsync(cleanBookId, effectiveBookId, ct);
                if (book != null)
                {
                    byte[]? pdfBytes = await TryLoadBookPdfBytesAsync(book, ct);
                    int fallbackPages = book.NoOfPages > 0 ? book.NoOfPages : 1;
                    string title = book.ItemName ?? "Book";

                    await extractionService.ExtractAndSaveFromPdfBytesAsync(
                        effectiveBookId,
                        pdfBytes,
                        title,
                        fallbackPages,
                        ct);

                    contentRows = await GetBookContentItemsByKeyAsync(cleanBookId, effectiveBookId, ct);
                }
            }

            IEnumerable<BookContentItem> filtered = contentRows;

            if (!string.IsNullOrWhiteSpace(type) && !string.Equals(type, "all", StringComparison.OrdinalIgnoreCase))
            {
                var normType = type.Trim().ToLowerInvariant();
                filtered = filtered.Where(x => x.ItemType != null && x.ItemType.ToLowerInvariant() == normType);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var q = search.Trim().ToLowerInvariant();
                filtered = filtered.Where(x =>
                    (x.Title != null && x.Title.ToLowerInvariant().Contains(q)) ||
                    (x.ParentTitle != null && x.ParentTitle.ToLowerInvariant().Contains(q)));
            }

            var items = filtered
                .OrderBy(x => x.SortOrder)
                .ThenBy(x => x.StartPage)
                .Select(x => new
                {
                    x.Id,
                    x.BookId,
                    x.ItemType,
                    x.Title,
                    x.ParentTitle,
                    x.StartPage,
                    x.EndPage,
                    x.SortOrder
                })
                .ToList();

            return Ok(new { items });
        }

        private async Task<List<BookContentItem>> GetBookContentItemsByKeyAsync(
     string rawBookId,
     Guid parsedBookId,
     CancellationToken ct)
        {
            var allRows = await _dbContext.BookContentItems
                .AsNoTracking()
                .ToListAsync(ct);

            return allRows
                .Where(x =>
                {
                    var val = x.BookId.ToString()?.Trim();
                    if (string.IsNullOrWhiteSpace(val)) return false;

                    if (parsedBookId != Guid.Empty && Guid.TryParse(val, out var rowGuid) && rowGuid == parsedBookId)
                        return true;

                    return string.Equals(val, rawBookId, StringComparison.OrdinalIgnoreCase);
                })
                .ToList();
        }

        private async Task<Book?> FindBookByKeyAsync(
            string rawBookId,
            Guid parsedBookId,
            CancellationToken ct)
        {
            var allBooks = await _dbContext.Books
                .AsNoTracking()
                .ToListAsync(ct);

            return allBooks.FirstOrDefault(b =>
            {
                var idVal = b.Id.ToString()?.Trim();
                if (string.IsNullOrWhiteSpace(idVal)) return false;

                if (parsedBookId != Guid.Empty && Guid.TryParse(idVal, out var bookGuid) && bookGuid == parsedBookId)
                    return true;

                if (int.TryParse(rawBookId, out var reqInt) && int.TryParse(idVal, out var bookInt) && bookInt == reqInt)
                    return true;

                return string.Equals(idVal, rawBookId, StringComparison.OrdinalIgnoreCase);
            });
        }
        private async Task<byte[]?> TryLoadBookPdfBytesAsync(object book, CancellationToken ct)
        {
            if (book == null)
                return null;

            var bookType = book.GetType();
            string[] candidatePropNames =
            {
        "PdfFilePath",
        "PdfPath",
        "FilePath",
        "StoragePath",
        "DocumentPath",
        "PdfUrl"
    };

            foreach (var propName in candidatePropNames)
            {
                var prop = bookType.GetProperty(propName);
                if (prop == null) continue;

                var rawValue = prop.GetValue(book)?.ToString()?.Trim();
                if (string.IsNullOrWhiteSpace(rawValue)) continue;

                
                if (!rawValue.StartsWith("http://", StringComparison.OrdinalIgnoreCase) &&
                    !rawValue.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                {
                    string fullPath = Path.IsPathRooted(rawValue)
                        ? rawValue
                        : Path.Combine(
                            _environment?.WebRootPath ?? Directory.GetCurrentDirectory(),
                            rawValue.TrimStart('~', '/', '\\'));

                    if (System.IO.File.Exists(fullPath))
                    {
                        return await System.IO.File.ReadAllBytesAsync(fullPath, ct);
                    }

                    string altPath = Path.Combine(
                        Directory.GetCurrentDirectory(),
                        rawValue.TrimStart('~', '/', '\\'));

                    if (System.IO.File.Exists(altPath))
                    {
                        return await System.IO.File.ReadAllBytesAsync(altPath, ct);
                    }
                }
            }

            return null;
        }
        [HttpGet("api/sliced-pdf/{bookId}")]
        [HttpGet("api/book-contents/{bookId}/pdf")]
        public async Task<IActionResult> GetSlicedContentPdf(
    string bookId,
    [FromQuery] int? itemId = null,
    [FromQuery] int startPage = 1,
    [FromQuery] int endPage = 1,
    CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(bookId))
                return BadRequest(new { message = "Invalid bookId." });

            string cleanBookId = bookId.Trim();
            bool hasParsedGuid = Guid.TryParse(cleanBookId, out var parsedBookId);
            Guid effectiveBookId = hasParsedGuid ? parsedBookId : Guid.Empty;

            if (itemId.HasValue && itemId.Value > 0)
            {
                var contentItem = await _dbContext.BookContentItems
                    .AsNoTracking()
                    .FirstOrDefaultAsync(x => x.Id == itemId.Value, ct);

                if (contentItem != null)
                {
                    startPage = contentItem.StartPage;
                    endPage = contentItem.EndPage;
                }
            }

            var book = await FindBookByKeyAsync(cleanBookId, effectiveBookId, ct);
            if (book == null)
                return NotFound(new { message = "Book not found." });

            byte[]? pdfBytes = await TryLoadBookPdfBytesAsync(book, ct);
            if (pdfBytes == null || pdfBytes.Length == 0)
                return NotFound(new { message = "PDF file not found on server for this book." });

            using var inputMs = new MemoryStream(pdfBytes);
            using var inputDoc = PdfReader.Open(inputMs, PdfDocumentOpenMode.Import);

            int totalPages = Math.Max(1, inputDoc.PageCount);
            int safeStart = Math.Clamp(startPage, 1, totalPages);
            int safeEnd = Math.Clamp(endPage <= 0 ? safeStart : endPage, safeStart, totalPages);

            using var outputDoc = new PdfDocument();
            for (int p = safeStart - 1; p < safeEnd; p++)
            {
                outputDoc.AddPage(inputDoc.Pages[p]);
            }

            using var outMs = new MemoryStream();
            outputDoc.Save(outMs, false);
            return File(outMs.ToArray(), "application/pdf", $"section-{safeStart}-{safeEnd}.pdf");
        }

        [HttpGet("api/book-remedies/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetBookRemedies(string identifier)
        {
            string cleanId = Uri.UnescapeDataString(identifier).Trim();
            Book? book = Guid.TryParse(cleanId, out Guid g)
                ? await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == g)
                : await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.ItemNo.ToLower() == cleanId.ToLower());

            if (book == null)
                return Ok(new BookIndexResponseDto { Remedies = new List<BookRemedyEntryDto>() });

            List<BookRemedyEntryDto> remedies = new();
            try
            {
                remedies = await _dbContext.BookRemedyIndexes
                    .AsNoTracking()
                    .Where(x => x.BookId == book.Id)
                    .OrderBy(x => x.PageNumber)
                    .ThenBy(x => x.Title)
                    .Select(x => new BookRemedyEntryDto
                    {
                        Id = x.Id,
                        Title = x.Title,
                        ShortCode = x.ShortCode,
                        ItemType = x.ItemType,
                        PageNumber = x.PageNumber,
                        EndPage = x.EndPage,
                        ChunkTable = x.ChunkTable
                    })
                    .ToListAsync();
            }
            catch { /* Table not created yet */ }

            return Ok(new BookIndexResponseDto
            {
                BookId = book.Id,
                ItemNo = book.ItemNo,
                TotalPages = book.NoOfPages,
                Remedies = remedies
            });
        }

        [HttpGet("api/search-book/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> SearchBookIndex(string identifier, [FromQuery] string q)
        {
            if (string.IsNullOrWhiteSpace(q))
                return Ok(new { matches = Array.Empty<BookSearchMatchDto>() });

            string term = q.Trim().ToLowerInvariant();
            string cleanId = Uri.UnescapeDataString(identifier).Trim();

            Book? book = Guid.TryParse(cleanId, out Guid g)
                ? await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == g)
                : await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.ItemNo.ToLower() == cleanId.ToLower());

            if (book == null)
                return Ok(new { matches = Array.Empty<BookSearchMatchDto>() });

            var matches = new List<BookSearchMatchDto>();
            try
            {
                var dbMatches = await _dbContext.BookRemedyIndexes
                    .AsNoTracking()
                    .Where(x => x.BookId == book.Id &&
                                (x.Title.ToLower().Contains(term) ||
                                 (x.ShortCode != null && x.ShortCode.ToLower().Contains(term)) ||
                                 (x.SearchText != null && x.SearchText.ToLower().Contains(term))))
                    .OrderBy(x => x.PageNumber)
                    .Take(200)
                    .ToListAsync();

                matches.AddRange(dbMatches.Select(m => new BookSearchMatchDto
                {
                    PageNumber = m.PageNumber,
                    Title = m.Title,
                    Source = m.ItemType,
                    Snippet = $"{(string.IsNullOrWhiteSpace(m.ShortCode) ? "" : m.ShortCode + " ")}{m.Title} — Page {m.PageNumber}",
                    ChunkTable = m.ChunkTable
                }));
            }
            catch { }

            return Ok(new { matches });
        }

        private async Task EnsureRemedyIndexTableAsync(CancellationToken ct = default)
        {
            if (_remedyTableEnsured)
                return;

            await _remedyTableLock.WaitAsync(ct);
            try
            {
                if (_remedyTableEnsured)
                    return;

                const string sql = @"
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'BookRemedyIndexes')
BEGIN
    CREATE TABLE [dbo].[BookRemedyIndexes] (
        [Id] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
        [BookId] UNIQUEIDENTIFIER NOT NULL,
        [ItemNo] NVARCHAR(100) NOT NULL,
        [Title] NVARCHAR(300) NOT NULL,
        [ShortCode] NVARCHAR(60) NULL,
        [ItemType] NVARCHAR(40) NOT NULL DEFAULT 'Remedy',
        [PageNumber] INT NOT NULL,
        [EndPage] INT NOT NULL,
        [ChunkTable] NVARCHAR(20) NULL,
        [ChunkId] UNIQUEIDENTIFIER NULL,
        [StoragePath] NVARCHAR(600) NULL,
        [SearchText] NVARCHAR(MAX) NULL,
        [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX [IX_BookRemedyIndexes_BookId_Page] ON [dbo].[BookRemedyIndexes]([BookId], [PageNumber]);
    CREATE INDEX [IX_BookRemedyIndexes_ItemNo] ON [dbo].[BookRemedyIndexes]([ItemNo]);
END";
                await _dbContext.Database.ExecuteSqlRawAsync(sql, ct);
                _remedyTableEnsured = true;
            }
            finally
            {
                _remedyTableLock.Release();
            }
        }

        [HttpGet("api/book-remedies/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetBookRemedies(string identifier, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(identifier))
                return Ok(new BookIndexResponseDto { Remedies = new List<BookRemedyEntryDto>() });

            string cleanId = Uri.UnescapeDataString(identifier).Trim();

            Book? book = Guid.TryParse(cleanId, out Guid g)
                ? await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == g, ct)
                : await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.ItemNo.ToLower() == cleanId.ToLower(), ct);

            if (book == null)
                return Ok(new BookIndexResponseDto { Remedies = new List<BookRemedyEntryDto>() });

            await EnsureRemedyIndexTableAsync(ct);

            List<BookRemedyEntryDto> remedies = await _dbContext.BookRemedyIndexes
                .AsNoTracking()
                .Where(x => x.BookId == book.Id)
                .OrderBy(x => x.PageNumber)
                .ThenBy(x => x.Title)
                .Select(x => new BookRemedyEntryDto
                {
                    Id = x.Id,
                    Title = x.Title,
                    ShortCode = x.ShortCode,
                    ItemType = x.ItemType,
                    PageNumber = x.PageNumber,
                    EndPage = x.EndPage,
                    ChunkTable = x.ChunkTable
                })
                .ToListAsync(ct);

            return Ok(new BookIndexResponseDto
            {
                BookId = book.Id,
                ItemNo = book.ItemNo,
                TotalPages = book.NoOfPages,
                Remedies = remedies
            });
        }

        [HttpGet("api/search-book/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> SearchBookIndex(string identifier, [FromQuery] string q, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(q) || string.IsNullOrWhiteSpace(identifier))
                return Ok(new { matches = Array.Empty<BookSearchMatchDto>() });

            string term = q.Trim().ToLowerInvariant();
            string cleanId = Uri.UnescapeDataString(identifier).Trim();

            Book? book = Guid.TryParse(cleanId, out Guid g)
                ? await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == g, ct)
                : await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.ItemNo.ToLower() == cleanId.ToLower(), ct);

            if (book == null)
                return Ok(new { matches = Array.Empty<BookSearchMatchDto>() });

            await EnsureRemedyIndexTableAsync(ct);

            var dbMatches = await _dbContext.BookRemedyIndexes
                .AsNoTracking()
                .Where(x => x.BookId == book.Id &&
                            (x.Title.ToLower().Contains(term) ||
                             (x.ShortCode != null && x.ShortCode.ToLower().Contains(term)) ||
                             (x.SearchText != null && x.SearchText.ToLower().Contains(term))))
                .OrderBy(x => x.PageNumber)
                .Take(200)
                .ToListAsync(ct);

            var matches = dbMatches.Select(m => new BookSearchMatchDto
            {
                PageNumber = m.PageNumber,
                Title = m.Title,
                Source = m.ItemType,
                Snippet = $"{(string.IsNullOrWhiteSpace(m.ShortCode) ? "" : m.ShortCode + " ")}{m.Title} — Page {m.PageNumber}",
                ChunkTable = m.ChunkTable
            }).ToList();

            return Ok(new { matches });
        }
    }

}