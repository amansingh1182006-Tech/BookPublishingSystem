using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Domain.Entities;
using Infrastructure.Persistence;
using Infrastructure.Storage;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.IO;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;

namespace BookPublishingSystem.Infrastructure.Services
{
    public class BookService : IBookService
    {
        private readonly ApplicationDbContext _dbContext;
        private readonly LocalSecureStorageService _storageService;
        private readonly IWebHostEnvironment _environment;
        private readonly IConfiguration _configuration;
        private readonly BookContentExtractionService _contentExtractor;

        public BookService(
            ApplicationDbContext dbContext,
            IStorageService storageService,
            IWebHostEnvironment environment,
            IConfiguration configuration,
            BookContentExtractionService contentExtractor)
        {
            _dbContext = dbContext;
            _storageService = (LocalSecureStorageService)storageService;
            _environment = environment;
            _configuration = configuration;
            _contentExtractor = contentExtractor;
        }

        public async Task<BookOperationResult> UploadFullBookAsync(BookUploadDto dto, ApplicationUser currentUser)
        {
            if (string.IsNullOrWhiteSpace(dto.ItemNo))
                return new BookOperationResult(false, 400, "Item Code is required.");

            try
            {
                string coverPath = "/images/default-cover.png";
                if (dto.CoverImage != null && dto.CoverImage.Length > 0)
                {
                    coverPath = await _storageService.SaveCoverImageAsync(dto.CoverImage, dto.ItemNo);
                }

                Guid? matchedAuthorMasterId = null;
                if (!string.IsNullOrWhiteSpace(dto.AuthorId) && Guid.TryParse(dto.AuthorId, out Guid parsedAuthGuid))
                {
                    matchedAuthorMasterId = parsedAuthGuid;
                }
                else if (!string.IsNullOrWhiteSpace(dto.AuthorName))
                {
                    var existingAuthor = await _dbContext.Authors
                        .FirstOrDefaultAsync(a => a.AuthorName.ToLower() == dto.AuthorName.Trim().ToLower());
                    if (existingAuthor != null)
                        matchedAuthorMasterId = existingAuthor.Id;
                }

                Guid? matchedVendorId = null;
                string finalVendorName = "In-House (B. Jain)";
                if (!string.IsNullOrWhiteSpace(dto.VendorName))
                {
                    string cleanVName = dto.VendorName.Trim().ToLower();
                    var existingVendor = await _dbContext.Vendors
                        .FirstOrDefaultAsync(v => v.Name.ToLower() == cleanVName || v.VendorCode.ToLower() == cleanVName);
                    if (existingVendor != null)
                    {
                        matchedVendorId = existingVendor.Id;
                        finalVendorName = existingVendor.Name;
                    }
                    else
                    {
                        finalVendorName = dto.VendorName.Trim();
                    }
                }

                var book = new Book
                {
                    Id = Guid.NewGuid(),
                    ItemNo = dto.ItemNo.Trim().ToUpper(),
                    ISBN = string.IsNullOrWhiteSpace(dto.ISBN) ? "N/A" : dto.ISBN.Trim(),
                    ItemName = dto.ItemName.Trim(),
                    CategoryCode = string.IsNullOrWhiteSpace(dto.CategoryCode) ? "HOMEO" : dto.CategoryCode.Trim(),
                    NoOfPages = dto.NoOfPages <= 0 ? 1 : dto.NoOfPages,
                    Language = string.IsNullOrWhiteSpace(dto.Language) ? "English" : dto.Language.Trim(),
                    Description = string.IsNullOrWhiteSpace(dto.Description) ? "Official Homoeopathy Publication" : dto.Description,
                    CoverImagePath = coverPath,
                    Price = dto.Price,
                    AuthorMasterId = matchedAuthorMasterId,
                    AuthorId = currentUser.Id,
                    VendorId = matchedVendorId,
                    VendorName = finalVendorName,
                    IsPublished = false,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                };

                _dbContext.Books.Add(book);
                List<InterleavedSegmentChunkInfo>? chunkInfos = null;

                if (dto.MainPdf != null && dto.MainPdf.Length > 0)
                {
                    chunkInfos = _storageService.ProcessAndSplitPdfInterleaved(dto.MainPdf, dto.ItemNo, 4);
                    AddSegmentsToContext(book.Id, chunkInfos);
                }

                await _dbContext.SaveChangesAsync();

                bool extractionWarning = false;
                try
                {
                    await SyncBookContentItemsAsync(book, dto.MainPdf);
                }
                catch
                {
                    extractionWarning = true;
                }

                await SeedInitialRemedyIndexAsync(book, chunkInfos);

                string message = (dto.MainPdf != null && dto.MainPdf.Length > 0)
                    ? $"Book '{book.ItemName}' split and saved directly to Desktop Storage successfully!"
                    : $"Book '{book.ItemName}' saved to Items list successfully (without PDF)!";

                return new BookOperationResult(
                    true,
                    200,
                    message,
                    book.Id,
                    extractionWarning ? "Book uploaded, but automatic PDF content indexing was skipped due to PDF structure." : null
                );
            }
            catch (Exception ex)
            {
                var inner = ex.InnerException ?? ex;
                return new BookOperationResult(false, 500, $"Server Error: {inner.Message}");
            }
        }

        public async Task<BookOperationResult> BulkUploadGridAsync(BulkGridUploadRequest request, ApplicationUser currentUser)
        {
            if (request == null || request.Books == null || !request.Books.Any())
                return new BookOperationResult(false, 400, "This is not Provide any book of data.");

            int successCount = 0;
            var errorLogs = new List<string>();

            for (int i = 0; i < request.Books.Count; i++)
            {
                var row = request.Books[i];
                if (string.IsNullOrWhiteSpace(row.ItemName)) continue;

                try
                {
                    Guid? matchedAuthorMasterId = null;
                    if (!string.IsNullOrWhiteSpace(row.AuthorName))
                    {
                        var existingAuthor = await _dbContext.Authors
                            .FirstOrDefaultAsync(a => a.AuthorName.ToLower() == row.AuthorName.Trim().ToLower());
                        if (existingAuthor != null) matchedAuthorMasterId = existingAuthor.Id;
                    }

                    Guid? matchedVendorId = null;
                    string finalVendorName = "In-House (B. Jain)";
                    if (!string.IsNullOrWhiteSpace(row.VendorName))
                    {
                        string cleanVName = row.VendorName.Trim().ToLower();
                        var existingVendor = await _dbContext.Vendors
                            .FirstOrDefaultAsync(v => v.Name.ToLower() == cleanVName || v.VendorCode.ToLower() == cleanVName);
                        if (existingVendor != null)
                        {
                            matchedVendorId = existingVendor.Id;
                            finalVendorName = existingVendor.Name;
                        }
                        else
                        {
                            finalVendorName = row.VendorName.Trim();
                        }
                    }

                    string itemNo = !string.IsNullOrWhiteSpace(row.ItemNo)
                        ? row.ItemNo.Trim().ToUpper()
                        : $"BK-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";

                    string coverPath = "/images/default-cover.png";
                    if (row.CoverImage != null && row.CoverImage.Length > 0)
                    {
                        coverPath = await _storageService.SaveCoverImageAsync(row.CoverImage, itemNo);
                    }

                    var book = new Book
                    {
                        Id = Guid.NewGuid(),
                        ItemNo = itemNo,
                        ISBN = string.IsNullOrWhiteSpace(row.ISBN) ? "N/A" : row.ISBN.Trim(),
                        ItemName = row.ItemName.Trim(),
                        CategoryCode = string.IsNullOrWhiteSpace(row.CategoryCode) ? "HOMEO" : row.CategoryCode.Trim(),
                        NoOfPages = row.NoOfPages <= 0 ? 100 : row.NoOfPages,
                        Language = string.IsNullOrWhiteSpace(row.Language) ? "English" : row.Language.Trim(),
                        Description = "Interactive Grid Bulk Uploaded Book",
                        CoverImagePath = coverPath,
                        Price = row.Price,
                        AuthorMasterId = matchedAuthorMasterId,
                        AuthorId = currentUser.Id,
                        VendorId = matchedVendorId,
                        VendorName = finalVendorName,
                        IsPublished = false,
                        CreatedAt = DateTime.UtcNow,
                        UpdatedAt = DateTime.UtcNow
                    };

                    _dbContext.Books.Add(book);

                    if (row.MainPdf != null && row.MainPdf.Length > 0)
                    {
                        var chunkInfos = _storageService.ProcessAndSplitPdfInterleaved(row.MainPdf, itemNo, 4);
                        AddSegmentsToContext(book.Id, chunkInfos);
                    }

                    successCount++;
                }
                catch (Exception exRow)
                {
                    errorLogs.Add($"Row {i + 1} ({row.ItemName}) error: {exRow.Message}");
                }
            }

            await _dbContext.SaveChangesAsync();

            return new BookOperationResult(
                true,
                200,
                $"{successCount} Books Save in list!",
                Errors: errorLogs
            );
        }

        public async Task<(bool Success, int StatusCode, string? ErrorMessage, object? Books)> GetMyBooksAsync()
        {
            try
            {
                var rawBooks = await _dbContext.Books
                    .Include(b => b.AuthorMaster)
                    .Include(b => b.Author)
                    .OrderByDescending(b => b.CreatedAt)
                    .ToListAsync();

                var categoriesMap = await _dbContext.Categories
                    .ToDictionaryAsync(c => c.CategoryCode.Trim().ToLower(), c => c.CategoryName);

                var royaltyBookIds = await _dbContext.VendorRoyaltyRules
                    .Where(r => r.IsRoyaltyApplicable && r.LiveStatus == "Live")
                    .Select(r => r.BookId)
                    .ToListAsync();

                var royaltySet = new HashSet<Guid>(royaltyBookIds);

                var books = rawBooks.Select(b =>
                {
                    string displayAuthor = b.AuthorMaster != null ? b.AuthorMaster.AuthorName : "Dr. Samuel Hahnemann";
                    if (string.IsNullOrWhiteSpace(displayAuthor))
                        displayAuthor = "Dr. Samuel Hahnemann";

                    string publisherName = b.Author != null ? (b.Author.FullName ?? b.Author.UserName) : "System Administrator";
                    string catCode = b.CategoryCode?.Trim() ?? "HOMEO";
                    string catName = categoriesMap.ContainsKey(catCode.ToLower()) ? categoriesMap[catCode.ToLower()] : catCode;

                    return new
                    {
                        id = b.Id,
                        itemNo = b.ItemNo,
                        itemName = b.ItemName,
                        isbn = b.ISBN,
                        categoryCode = catCode,
                        categoryName = catName,
                        noOfPages = b.NoOfPages,
                        language = b.Language,
                        description = b.Description,
                        price = b.Price,
                        image = b.CoverImagePath,
                        authorName = displayAuthor,
                        author = displayAuthor,
                        publishedBy = publisherName,
                        createdBy = publisherName,
                        vendorId = b.VendorId,
                        vendorName = !string.IsNullOrWhiteSpace(b.VendorName) ? b.VendorName : "In-House (B. Jain)",
                        isRoyaltyApplicable = royaltySet.Contains(b.Id),
                        isPublished = b.IsPublished,
                        createdAt = b.CreatedAt
                    };
                }).ToList();

                return (true, 200, null, books);
            }
            catch (Exception ex)
            {
                return (false, 500, "Error fetching books: " + ex.Message, null);
            }
        }

        public async Task<BookOperationResult> ApproveBookAsync(string id)
        {
            if (string.IsNullOrWhiteSpace(id))
                return new BookOperationResult(false, 400, "Invalid Book Identifier.");

            try
            {
                var book = await FindBookByIdentifierAsync(id);
                if (book == null)
                    return new BookOperationResult(false, 404, $"Book '{id}' Not in Database.");

                book.IsPublished = true;
                book.UpdatedAt = DateTime.UtcNow;
                await _dbContext.SaveChangesAsync();

                return new BookOperationResult(true, 200, $"Book '{book.ItemName}' approved & live on Store!");
            }
            catch (Exception ex)
            {
                var errorMsg = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return new BookOperationResult(false, 500, "Approval Error: " + errorMsg);
            }
        }

        public async Task<BookOperationResult> UpdateBookAsync(string id, BookUpdateDto dto)
        {
            if (string.IsNullOrWhiteSpace(id))
                return new BookOperationResult(false, 400, "Book ID is required.");

            try
            {
                var book = await FindBookByIdentifierAsync(id);
                if (book == null)
                    return new BookOperationResult(false, 404, $"Book '{id}' Not in Database.");

                if (!string.IsNullOrWhiteSpace(dto.ItemName)) book.ItemName = dto.ItemName.Trim();
                if (dto.Price >= 0) book.Price = dto.Price;
                if (dto.NoOfPages > 0) book.NoOfPages = dto.NoOfPages;
                if (!string.IsNullOrWhiteSpace(dto.Language)) book.Language = dto.Language.Trim();
                if (!string.IsNullOrWhiteSpace(dto.CategoryCode)) book.CategoryCode = dto.CategoryCode.Trim();
                if (!string.IsNullOrWhiteSpace(dto.Description)) book.Description = dto.Description.Trim();

                if (!string.IsNullOrWhiteSpace(dto.AuthorId) && Guid.TryParse(dto.AuthorId, out Guid updatedAuthGuid))
                    book.AuthorMasterId = updatedAuthGuid;

                if (dto.CoverImage != null && dto.CoverImage.Length > 0)
                    book.CoverImagePath = await _storageService.SaveCoverImageAsync(dto.CoverImage, book.ItemNo);

                if (dto.MainPdf != null && dto.MainPdf.Length > 0)
                {
                    _dbContext.BookSegmentsAlpha.RemoveRange(_dbContext.BookSegmentsAlpha.Where(s => s.BookId == book.Id));
                    _dbContext.BookSegmentsBeta.RemoveRange(_dbContext.BookSegmentsBeta.Where(s => s.BookId == book.Id));
                    _dbContext.BookSegmentsGamma.RemoveRange(_dbContext.BookSegmentsGamma.Where(s => s.BookId == book.Id));

                    var chunkInfos = _storageService.ProcessAndSplitPdfInterleaved(dto.MainPdf, book.ItemNo, 4);
                    AddSegmentsToContext(book.Id, chunkInfos);
                }

                book.UpdatedAt = DateTime.UtcNow;
                await _dbContext.SaveChangesAsync();

                string? warning = null;
                if (dto.MainPdf != null && dto.MainPdf.Length > 0)
                {
                    try
                    {
                        await SyncBookContentItemsAsync(book, dto.MainPdf);
                    }
                    catch (Exception ex)
                    {
                        warning = $"Book updated, but PDF content indexing was skipped: {ex.Message}";
                    }
                }

                return new BookOperationResult(
                    true,
                    200,
                    $"Book '{book.ItemName}' details updated successfully!",
                    BookId: book.Id,
                    Warning: warning
                );
            }
            catch (Exception ex)
            {
                var errorMsg = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return new BookOperationResult(false, 500, "Update Error: " + errorMsg);
            }
        }

        public async Task<BookOperationResult> DeleteBookAsync(string id)
        {
            if (string.IsNullOrWhiteSpace(id))
                return new BookOperationResult(false, 400, "Invalid Book Identifier.");

            string cleanId = Uri.UnescapeDataString(id).Trim();

            try
            {
                Book? book = await FindBookByIdentifierAsync(cleanId)
                    ?? await _dbContext.Books.FirstOrDefaultAsync(b => b.ItemName.ToLower() == cleanId.ToLower());

                if (book == null)
                    return new BookOperationResult(false, 404, $"Book '{cleanId}' Not in Database.");

                Guid targetBookId = book.Id;

                var readingProgress = await _dbContext.UserReadingProgress.Where(p => p.BookId == targetBookId).ToListAsync();
                if (readingProgress.Any()) _dbContext.UserReadingProgress.RemoveRange(readingProgress);

                var alphaSegments = await _dbContext.BookSegmentsAlpha.Where(s => s.BookId == targetBookId).ToListAsync();
                if (alphaSegments.Any()) _dbContext.BookSegmentsAlpha.RemoveRange(alphaSegments);

                var betaSegments = await _dbContext.BookSegmentsBeta.Where(s => s.BookId == targetBookId).ToListAsync();
                if (betaSegments.Any()) _dbContext.BookSegmentsBeta.RemoveRange(betaSegments);

                var gammaSegments = await _dbContext.BookSegmentsGamma.Where(s => s.BookId == targetBookId).ToListAsync();
                if (gammaSegments.Any()) _dbContext.BookSegmentsGamma.RemoveRange(gammaSegments);

                var bundleItems = await _dbContext.BundleItems.Where(bi => bi.BookId == targetBookId).ToListAsync();
                if (bundleItems.Any()) _dbContext.BundleItems.RemoveRange(bundleItems);

                var royaltyRules = await _dbContext.VendorRoyaltyRules.Where(r => r.BookId == targetBookId).ToListAsync();
                if (royaltyRules.Any()) _dbContext.VendorRoyaltyRules.RemoveRange(royaltyRules);

                var royaltyTxns = await _dbContext.VendorRoyaltyTransactions.Where(t => t.BookId == targetBookId).ToListAsync();
                if (royaltyTxns.Any()) _dbContext.VendorRoyaltyTransactions.RemoveRange(royaltyTxns);

                var linkedCustomers = await _dbContext.Customers.Where(c => c.BookId == targetBookId).ToListAsync();
                if (linkedCustomers.Any())
                {
                    var fallbackBook = await _dbContext.Books.FirstOrDefaultAsync(b => b.Id != targetBookId);
                    if (fallbackBook != null)
                    {
                        foreach (var cust in linkedCustomers) cust.BookId = fallbackBook.Id;
                    }
                    else
                    {
                        _dbContext.Customers.RemoveRange(linkedCustomers);
                    }
                }

                _dbContext.Books.Remove(book);
                await _dbContext.SaveChangesAsync();

                return new BookOperationResult(true, 200, $"Book '{book.ItemName}' deleted successfully!");
            }
            catch (Exception ex)
            {
                var msg = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return new BookOperationResult(false, 500, "Delete Error: " + msg);
            }
        }

        public async Task<PdfStreamResult> GetViewPdfAsync(string identifier)
        {
            if (string.IsNullOrWhiteSpace(identifier))
                return new PdfStreamResult(false, 400, "Identifier is required.");

            string cleanId = Uri.UnescapeDataString(identifier).Trim();
            var book = await FindBookByIdentifierAsync(cleanId);
            if (book == null)
                return new PdfStreamResult(false, 404, $"Book '{cleanId}' Not in Database.");

            var combinedList = await GetCombinedSegmentsAsync(book.Id);
            if (!combinedList.Any())
            {
                var fallbackBytes = await TryReadFallbackPdfAsync(book);
                if (fallbackBytes == null)
                    return new PdfStreamResult(false, 404, "PDF Segments missing on storage.");

                return new PdfStreamResult(true, 200, Bytes: fallbackBytes, FileName: $"{book.ItemNo}.pdf", BookId: book.Id, ItemNo: book.ItemNo);
            }

            try
            {
                var (pdfBytes, totalPages) = StitchInterleavedPdf(book, combinedList);
                if (pdfBytes == null || totalPages == 0)
                    return new PdfStreamResult(false, 404, "PDF Chunks is not Available on Physical Disk.");

                return new PdfStreamResult(true, 200, Bytes: pdfBytes, FileName: $"{book.ItemNo}.pdf", BookId: book.Id, ItemNo: book.ItemNo, TotalPages: totalPages);
            }
            catch (Exception ex)
            {
                return new PdfStreamResult(false, 500, $"PDF Stitching Error: {ex.Message}");
            }
        }

        public async Task<PdfStreamResult> GetCompleteBookPdfAsync(string identifier)
        {
            if (string.IsNullOrWhiteSpace(identifier))
                return new PdfStreamResult(false, 400, "Book identifier is required.");

            string cleanId = Uri.UnescapeDataString(identifier).Trim();
            var book = await FindBookByIdentifierAsync(cleanId);
            if (book == null)
                return new PdfStreamResult(false, 404, $"Book '{cleanId}' not found in database.");

            var combinedList = await GetCombinedSegmentsAsync(book.Id);
            byte[]? pdfBytes;
            int totalPages = 0;

            if (!combinedList.Any())
            {
                pdfBytes = await TryReadFallbackPdfAsync(book);
                if (pdfBytes == null)
                    return new PdfStreamResult(false, 404, "PDF segments or file missing on storage.");

                using var checkDoc = PdfReader.Open(new MemoryStream(pdfBytes), PdfDocumentOpenMode.InformationOnly);
                totalPages = checkDoc.PageCount;
            }
            else
            {
                try
                {
                    (pdfBytes, totalPages) = StitchInterleavedPdf(book, combinedList);
                    if (pdfBytes == null || totalPages == 0)
                        return new PdfStreamResult(false, 404, "PDF chunks are not available on physical disk.");
                }
                catch (Exception ex)
                {
                    return new PdfStreamResult(false, 500, $"PDF Stitching Error: {ex.Message}");
                }
            }

            return new PdfStreamResult(
                true,
                200,
                Bytes: pdfBytes,
                FileName: $"{book.ItemNo}.pdf",
                BookId: book.Id,
                ItemNo: book.ItemNo,
                TotalPages: totalPages
            );
        }

        public async Task<BookOperationResult> SyncRemedyIndexAsync(string identifier, List<BookRemedyEntryDto> entries)
        {
            try
            {
                await EnsureRemedyIndexTableAsync();
                string cleanId = Uri.UnescapeDataString(identifier).Trim();

                var book = await FindBookByIdentifierAsync(cleanId);
                if (book == null)
                    return new BookOperationResult(false, 404, "Book not found.");

                var existing = await _dbContext.BookRemedyIndexes.Where(x => x.BookId == book.Id).ToListAsync();
                if (existing.Any()) _dbContext.BookRemedyIndexes.RemoveRange(existing);

                var alphaFirst = await _dbContext.BookSegmentsAlpha.FirstOrDefaultAsync(s => s.BookId == book.Id);
                var betaFirst = await _dbContext.BookSegmentsBeta.FirstOrDefaultAsync(s => s.BookId == book.Id);
                var gammaFirst = await _dbContext.BookSegmentsGamma.FirstOrDefaultAsync(s => s.BookId == book.Id);

                var rows = (entries ?? new List<BookRemedyEntryDto>())
                    .Where(e => !string.IsNullOrWhiteSpace(e.Title) && e.PageNumber > 0)
                    .Select(e =>
                    {
                        int turn = ((e.PageNumber - 1) / 4) % 3;
                        string chunkTable = !string.IsNullOrWhiteSpace(e.ChunkTable)
                            ? e.ChunkTable!
                            : (turn == 0 ? "Alpha" : turn == 1 ? "Beta" : "Gamma");

                        Guid? chunkId = chunkTable switch
                        {
                            "Alpha" => alphaFirst?.Id,
                            "Beta" => betaFirst?.Id,
                            _ => gammaFirst?.Id
                        };

                        string? storagePath = chunkTable switch
                        {
                            "Alpha" => alphaFirst?.StorageRelativePath,
                            "Beta" => betaFirst?.StorageRelativePath,
                            _ => gammaFirst?.StorageRelativePath
                        };

                        string title = e.Title.Trim();
                        string? shortCode = e.ShortCode?.Trim();

                        return new BookRemedyIndex
                        {
                            Id = Guid.NewGuid(),
                            BookId = book.Id,
                            ItemNo = book.ItemNo,
                            Title = title,
                            ShortCode = shortCode,
                            ItemType = string.IsNullOrWhiteSpace(e.ItemType) ? "Remedy" : e.ItemType.Trim(),
                            PageNumber = e.PageNumber,
                            EndPage = e.EndPage > 0 ? e.EndPage : e.PageNumber,
                            ChunkTable = chunkTable,
                            ChunkId = chunkId,
                            StoragePath = storagePath,
                            SearchText = $"{shortCode} {title}".Trim(),
                            CreatedAt = DateTime.UtcNow
                        };
                    })
                    .ToList();

                if (rows.Any()) await _dbContext.BookRemedyIndexes.AddRangeAsync(rows);
                await _dbContext.SaveChangesAsync();

                return new BookOperationResult(true, 200, "Synced", Count: rows.Count);
            }
            catch (Exception ex)
            {
                var msg = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
                return new BookOperationResult(false, 500, $"Sync error: {msg}");
            }
        }

        private async Task<Book?> FindBookByIdentifierAsync(string identifier)
        {
            if (Guid.TryParse(identifier, out Guid parsedGuid))
            {
                var byId = await _dbContext.Books.FirstOrDefaultAsync(b => b.Id == parsedGuid);
                if (byId != null) return byId;
            }
            return await _dbContext.Books.FirstOrDefaultAsync(b => b.ItemNo.ToLower() == identifier.Trim().ToLower());
        }

        private void AddSegmentsToContext(Guid bookId, List<InterleavedSegmentChunkInfo> chunkInfos)
        {
            foreach (var info in chunkInfos)
            {
                if (info.TableTarget == "Alpha")
                {
                    _dbContext.BookSegmentsAlpha.Add(new BookSegmentAlpha
                    {
                        Id = info.ChunkId,
                        BookId = bookId,
                        ParentChunkId = info.ParentChunkId,
                        StorageRelativePath = info.StorageRelativePath,
                        CreatedAt = DateTime.UtcNow
                    });
                }
                else if (info.TableTarget == "Beta")
                {
                    _dbContext.BookSegmentsBeta.Add(new BookSegmentBeta
                    {
                        Id = info.ChunkId,
                        BookId = bookId,
                        ParentChunkId = info.ParentChunkId,
                        StorageRelativePath = info.StorageRelativePath,
                        CreatedAt = DateTime.UtcNow
                    });
                }
                else
                {
                    _dbContext.BookSegmentsGamma.Add(new BookSegmentGamma
                    {
                        Id = info.ChunkId,
                        BookId = bookId,
                        ParentChunkId = info.ParentChunkId,
                        StorageRelativePath = info.StorageRelativePath,
                        CreatedAt = DateTime.UtcNow
                    });
                }
            }
        }

        private async Task<List<SegmentNode>> GetCombinedSegmentsAsync(Guid bookId)
        {
            var alpha = await _dbContext.BookSegmentsAlpha.Where(s => s.BookId == bookId).ToListAsync();
            var beta = await _dbContext.BookSegmentsBeta.Where(s => s.BookId == bookId).ToListAsync();
            var gamma = await _dbContext.BookSegmentsGamma.Where(s => s.BookId == bookId).ToListAsync();

            var list = new List<SegmentNode>();
            list.AddRange(alpha.Select(a => new SegmentNode { Id = a.Id, ParentId = a.ParentChunkId, Path = a.StorageRelativePath }));
            list.AddRange(beta.Select(b => new SegmentNode { Id = b.Id, ParentId = b.ParentChunkId, Path = b.StorageRelativePath }));
            list.AddRange(gamma.Select(g => new SegmentNode { Id = g.Id, ParentId = g.ParentChunkId, Path = g.StorageRelativePath }));
            return list;
        }

        private async Task<byte[]?> TryReadFallbackPdfAsync(Book book)
        {
            string uploadsFolder = Path.Combine(_environment.WebRootPath ?? "", "uploads", "books");
            string physicalFilePath = Path.Combine(uploadsFolder, $"{book.Id}.pdf");

            if (!File.Exists(physicalFilePath))
                physicalFilePath = Path.Combine(uploadsFolder, $"{book.ItemNo}.pdf");

            return File.Exists(physicalFilePath) ? await File.ReadAllBytesAsync(physicalFilePath) : null;
        }

        private (byte[]? Bytes, int TotalPages) StitchInterleavedPdf(Book book, List<SegmentNode> combinedList)
        {
            var orderedSegments = new List<SegmentNode>();
            var current = combinedList.FirstOrDefault(s => s.ParentId == null);

            while (current != null)
            {
                orderedSegments.Add(current);
                current = combinedList.FirstOrDefault(s => s.ParentId == current.Id);
            }

            if (!orderedSegments.Any()) orderedSegments = combinedList;

            var openedDocuments = new List<PdfDocument>();
            var extractedPages = new List<PdfPage>();

            try
            {
                string desktopBasePath = _configuration["StorageSettings:BaseDrivePath"] ?? @"C:\RadarBooks\B.Jain Store Book";

                foreach (var seg in orderedSegments)
                {
                    string physicalPath = seg.Path;

                    if (!File.Exists(physicalPath))
                    {
                        string cleanPath = seg.Path.TrimStart('/', '\\').Replace("/", Path.DirectorySeparatorChar.ToString());
                        physicalPath = Path.Combine(_environment.ContentRootPath, cleanPath);
                    }

                    if (!File.Exists(physicalPath))
                    {
                        string fileName = Path.GetFileName(seg.Path);
                        string folderName = seg.Path.Contains("Alpha") ? "Alpha_Storage"
                            : (seg.Path.Contains("Beta") ? "Beta_Storage" : "Gamma_Storage");
                        physicalPath = Path.Combine(desktopBasePath, "Books", book.ItemNo.Trim().ToUpper(), folderName, fileName);
                    }

                    if (File.Exists(physicalPath))
                    {
                        PdfDocument inputChunk = PdfReader.Open(physicalPath, PdfDocumentOpenMode.Import);
                        openedDocuments.Add(inputChunk);

                        for (int pageIdx = 0; pageIdx < inputChunk.PageCount; pageIdx++)
                            extractedPages.Add(inputChunk.Pages[pageIdx]);
                    }
                }

                if (!extractedPages.Any()) return (null, 0);

                int pagesPerChunk = 4;
                int totalExtracted = extractedPages.Count;
                PdfPage[] reorderedArray = new PdfPage[totalExtracted];

                var unmappedIndices = Enumerable.Range(0, totalExtracted).ToList();
                int currentSourceIdx = 0;
                int step = 2;

                while (unmappedIndices.Count > 0 && currentSourceIdx < totalExtracted)
                {
                    int targetIndexInChunk = 0;
                    for (int k = 0; k < pagesPerChunk && unmappedIndices.Count > 0; k++)
                    {
                        if (targetIndexInChunk >= unmappedIndices.Count) targetIndexInChunk = 0;
                        int originalPageIndex = unmappedIndices[targetIndexInChunk];

                        if (originalPageIndex < totalExtracted)
                            reorderedArray[originalPageIndex] = extractedPages[currentSourceIdx++];

                        unmappedIndices.RemoveAt(targetIndexInChunk);
                        targetIndexInChunk += (step - 1);
                    }
                }

                using var outputDocument = new PdfDocument();
                for (int i = 0; i < totalExtracted; i++)
                    outputDocument.AddPage(reorderedArray[i] ?? extractedPages[i]);

                using var ms = new MemoryStream();
                outputDocument.Save(ms, false);
                return (ms.ToArray(), outputDocument.PageCount);
            }
            finally
            {
                foreach (var doc in openedDocuments) doc.Dispose();
            }
        }

        private async Task SyncBookContentItemsAsync(Book book, IFormFile? pdfFile)
        {
            if (pdfFile == null || pdfFile.Length <= 0) return;

            using var ms = new MemoryStream();
            await pdfFile.CopyToAsync(ms);
            await _contentExtractor.ExtractAndSaveFromPdfBytesAsync(
                book.Id,
                ms.ToArray(),
                book.ItemName,
                book.NoOfPages);
        }

        private async Task EnsureRemedyIndexTableAsync()
        {
            const string sql = @"
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'BookRemedyIndexes' AND schema_id = SCHEMA_ID('dbo'))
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
            await _dbContext.Database.ExecuteSqlRawAsync(sql);
        }

        private async Task SeedInitialRemedyIndexAsync(Book book, List<InterleavedSegmentChunkInfo>? chunkInfos)
        {
            await EnsureRemedyIndexTableAsync();

            bool alreadyExists = await _dbContext.BookRemedyIndexes.AnyAsync(x => x.BookId == book.Id);
            if (alreadyExists) return;

            var chunks = chunkInfos ?? new List<InterleavedSegmentChunkInfo>();
            var firstChunk = chunks.FirstOrDefault();

            var entry = new BookRemedyIndex
            {
                Id = Guid.NewGuid(),
                BookId = book.Id,
                ItemNo = book.ItemNo,
                Title = $"{book.ItemName} (Full Book)",
                ShortCode = book.ItemNo,
                ItemType = "Book",
                PageNumber = 1,
                EndPage = Math.Max(1, book.NoOfPages),
                ChunkTable = firstChunk?.TableTarget ?? "Alpha",
                ChunkId = firstChunk?.ChunkId,
                StoragePath = firstChunk?.StorageRelativePath,
                SearchText = $"{book.ItemNo} {book.ItemName} {book.ISBN}".Trim(),
                CreatedAt = DateTime.UtcNow
            };

            await _dbContext.BookRemedyIndexes.AddAsync(entry);
            await _dbContext.SaveChangesAsync();
        }

        public async Task<(bool Success, int StatusCode, string Message, object? Data)> GetReaderContentAsync(string identifier)
        {
            if (string.IsNullOrWhiteSpace(identifier))
                return (false, 400, "Identifier is required.", null);

            var pdfResult = await GetCompleteBookPdfAsync(identifier);
            if (!pdfResult.Success || pdfResult.Bytes == null)
                return (false, pdfResult.StatusCode, pdfResult.ErrorMessage ?? "PDF not available.", null);

            var pages = ExtractPagesTextFromPdfBytes(pdfResult.Bytes);
            var remedies = BuildRemedySections(pages, pdfResult.ItemNo ?? identifier);

            return (true, 200, "OK", new
            {
                bookId = pdfResult.BookId,
                itemNo = pdfResult.ItemNo,
                totalPages = pages.Count,
                remedies // [{ id, title, startPage, endPage, paragraphs: [...] }]
            });
        }

        private List<(int PageNumber, string Text)> ExtractPagesTextFromPdfBytes(byte[] pdfBytes)
        {
            var pages = new List<(int PageNumber, string Text)>();
            if (pdfBytes == null || pdfBytes.Length == 0)
                return pages;

            // Note: Agar aapke project mein PdfPig ya iText7 installed hai to yahan real page text extract karein.
            // Fallback: PdfSharpCore se page count nikal kar placeholder page entries banata hai.
            try
            {
                using var ms = new MemoryStream(pdfBytes);
                using var doc = PdfReader.Open(ms, PdfDocumentOpenMode.InformationOnly);
                int count = Math.Max(1, doc.PageCount);
                for (int i = 1; i <= count; i++)
                    pages.Add((i, string.Empty));
            }
            catch
            {
                pages.Add((1, string.Empty));
            }

            return pages;
        }

        private List<object> BuildRemedySections(List<(int PageNumber, string Text)> pages, string fallbackTitle)
        {
            var sections = new List<object>();

            var nonEmptyPages = pages
                .Where(p => !string.IsNullOrWhiteSpace(p.Text))
                .OrderBy(p => p.PageNumber)
                .ToList();

            if (!nonEmptyPages.Any())
            {
                sections.Add(new
                {
                    id = "full-book",
                    title = fallbackTitle,
                    startPage = 1,
                    endPage = Math.Max(1, pages.Count),
                    paragraphs = new[] { "Text extraction is not available for this PDF yet (scanned PDF or missing PDF text parser)." }
                });
                return sections;
            }

            var headingRegex = new System.Text.RegularExpressions.Regex(
                @"^(?:REMEDY|CHAPTER|SECTION)?\s*([A-Z][A-Za-z\-]+(?:\s+[A-Z][A-Za-z\-]+){0,2})\s*$",
                System.Text.RegularExpressions.RegexOptions.Multiline);

            string currentTitle = fallbackTitle;
            int currentStartPage = nonEmptyPages.First().PageNumber;
            var currentParagraphs = new List<string>();
            int idx = 1;

            foreach (var page in nonEmptyPages)
            {
                var lines = page.Text
                    .Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries)
                    .Select(l => l.Trim())
                    .Where(l => l.Length > 0);

                foreach (var line in lines)
                {
                    bool isHeading = line.Length <= 45
                        && line == line.ToUpperInvariant()
                        && line.Any(char.IsLetter)
                        && headingRegex.IsMatch(line);

                    if (isHeading && currentParagraphs.Count > 0)
                    {
                        sections.Add(new
                        {
                            id = $"rem-{idx++}",
                            title = currentTitle,
                            startPage = currentStartPage,
                            endPage = page.PageNumber,
                            paragraphs = currentParagraphs.ToArray()
                        });

                        currentTitle = line;
                        currentStartPage = page.PageNumber;
                        currentParagraphs = new List<string>();
                    }
                    else
                    {
                        currentParagraphs.Add(line);
                    }
                }
            }

            if (currentParagraphs.Count > 0)
            {
                sections.Add(new
                {
                    id = $"rem-{idx}",
                    title = currentTitle,
                    startPage = currentStartPage,
                    endPage = nonEmptyPages.Last().PageNumber,
                    paragraphs = currentParagraphs.ToArray()
                });
            }

            return sections;
        }
    }
}