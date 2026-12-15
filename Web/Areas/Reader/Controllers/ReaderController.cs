using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Domain.Entities;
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
        public async Task<IActionResult> GetBookContents(
    [FromRoute] Guid bookId,
    [FromQuery] string? type = null,
    [FromQuery] string? search = null,
    CancellationToken cancellationToken = default)
        {
            if (bookId == Guid.Empty)
                return BadRequest(new { message = "Invalid bookId." });

            var result = await _bookContentService.GetBookContentsAsync(bookId, type, search, cancellationToken);
            return Ok(result);
        }

        [HttpGet("api/book-contents/{bookId:guid}/{itemId:int}/pdf")]
        public async Task<IActionResult> GetBookContentItemPdf(
            [FromRoute] Guid bookId,
            [FromRoute] int itemId,
            CancellationToken cancellationToken = default)
        {
            if (bookId == Guid.Empty || itemId == 0)
                return BadRequest(new { message = "Invalid bookId or itemId." });

            var item = await _bookContentService.GetContentItemByIdAsync(bookId, itemId, cancellationToken);
            if (item is null)
                return NotFound(new { message = "Content or remedy item not found." });

            byte[]? pdfBytes = await _bookContentService.ExtractItemPdfAsync(
                bookId,
                itemId,
                (Guid id, CancellationToken ct) => ReassembleFullPdfBytesAsync(id, ct),
                cancellationToken);

            if (pdfBytes is null || pdfBytes.Length == 0)
                return NotFound(new { message = "Could not generate PDF for the selected item." });

            Response.Headers["X-Content-Type-Options"] = "nosniff";
            Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
            Response.Headers["Content-Disposition"] = "inline";

            return File(pdfBytes, "application/pdf");
        }
        private async Task<byte[]?> ReassembleFullPdfBytesAsync(Guid bookId, CancellationToken cancellationToken)
        {
            var book = await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync(b => b.Id == bookId, cancellationToken);
            if (book == null) return null;

            var alphaSegments = await _dbContext.BookSegmentsAlpha.Where(s => s.BookId == bookId).ToListAsync(cancellationToken);
            var betaSegments = await _dbContext.BookSegmentsBeta.Where(s => s.BookId == bookId).ToListAsync(cancellationToken);
            var gammaSegments = await _dbContext.BookSegmentsGamma.Where(s => s.BookId == bookId).ToListAsync(cancellationToken);

            var combinedList = new List<SegmentNode>();
            combinedList.AddRange(alphaSegments.Select(a => new SegmentNode { Id = a.Id, ParentId = a.ParentChunkId, Path = a.StorageRelativePath }));
            combinedList.AddRange(betaSegments.Select(b => new SegmentNode { Id = b.Id, ParentId = b.ParentChunkId, Path = b.StorageRelativePath }));
            combinedList.AddRange(gammaSegments.Select(g => new SegmentNode { Id = g.Id, ParentId = g.ParentChunkId, Path = g.StorageRelativePath }));

            if (!combinedList.Any())
            {
                string physicalFilePath = Path.Combine(_environment.WebRootPath, "uploads", "books", $"{bookId}.pdf");
                if (System.IO.File.Exists(physicalFilePath))
                    return await System.IO.File.ReadAllBytesAsync(physicalFilePath, cancellationToken);

                return null;
            }

            var orderedSegments = new List<SegmentNode>();
            var current = combinedList.FirstOrDefault(s => s.ParentId == null);
            while (current != null)
            {
                orderedSegments.Add(current);
                current = combinedList.FirstOrDefault(s => s.ParentId == current.Id);
            }
            if (!orderedSegments.Any()) orderedSegments = combinedList;

            var openedDocuments = new List<PdfDocument>();
            try
            {
                using var outputDocument = new PdfDocument();
                foreach (var seg in orderedSegments)
                {
                    string physicalPath = Path.Combine(_environment.ContentRootPath, seg.Path);
                    if (System.IO.File.Exists(physicalPath))
                    {
                        var inputChunk = PdfReader.Open(physicalPath, PdfDocumentOpenMode.Import);
                        openedDocuments.Add(inputChunk);
                        for (int pageIdx = 0; pageIdx < inputChunk.PageCount; pageIdx++)
                        {
                            outputDocument.AddPage(inputChunk.Pages[pageIdx]);
                        }
                    }
                }

                if (outputDocument.PageCount == 0) return null;

                using var ms = new MemoryStream();
                outputDocument.Save(ms, false);
                return ms.ToArray();
            }
            finally
            {
                foreach (var doc in openedDocuments) doc.Dispose();
            }
        }


    }

}