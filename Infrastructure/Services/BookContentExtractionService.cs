using BookPublishingSystem.Domain.Entities;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.IO;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace BookPublishingSystem.Infrastructure.Services
{
    public sealed class BookContentExtractionService
    {
        private readonly ApplicationDbContext _dbContext;

        private static readonly Regex ChapterRegex = new(
            @"^(CHAPTER\s+[\divxlcdm]+|PART\s+[\divxlcdm]+|SECTION\s+[\divxlcdm]+|INTRODUCTION|PREFACE|CONTENTS|TABLE\s+OF\s+CONTENTS|MATERIA\s+MEDICA|REPERTORY|INDEX|APPENDIX)\b.*$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

        private static readonly Regex RemedyLineRegex = new(
            @"^[A-Z][A-Z\s\-'\.]{2,55}$",
            RegexOptions.Compiled);

        private static readonly HashSet<string> NoiseTokens = new(StringComparer.OrdinalIgnoreCase)
        {
            "HOMEOPATHYBOOKS", "CONCORDANT REFERENCE", "USER", "JAIN DRM", "PAGE", "CONTENTS"
        };

        public BookContentExtractionService(ApplicationDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task<int> ExtractAndSaveFromPdfBytesAsync(
            Guid bookId,
            byte[]? pdfBytes,
            string bookTitle,
            int totalPagesFallback,
            CancellationToken cancellationToken = default)
        {
            var extractedItems = new List<BookContentItem>();
            int totalPages = totalPagesFallback > 0 ? totalPagesFallback : 1;

            if (pdfBytes != null && pdfBytes.Length > 0)
            {
                using var ms = new MemoryStream(pdfBytes);
                using var doc = PdfReader.Open(ms, PdfDocumentOpenMode.Import);
                totalPages = Math.Max(1, doc.PageCount);

                // 1. Pehle PDF Outlines / Bookmarks check karein (agar PDF me TOC bookmarks hain)
                if (doc.Outlines != null && doc.Outlines.Count > 0)
                {
                    int sort = 1;
                    foreach (var outline in doc.Outlines)
                    {
                        string title = outline.Title?.Trim() ?? string.Empty;
                        if (string.IsNullOrWhiteSpace(title)) continue;

                        int startPage = 1;
                        if (outline.DestinationPage != null)
                        {
                            int pageIndex = FindDestinationPageIndex(doc, outline.DestinationPage);
                            if (pageIndex >= 0) startPage = pageIndex + 1;
                        }

                        string itemType = DetectItemType(title);
                        extractedItems.Add(new BookContentItem
                        {
                            BookId = bookId,
                            ItemType = itemType,
                            Title = CleanTitle(title),
                            ParentTitle = itemType == "remedy" ? "Remedies" : null,
                            StartPage = startPage,
                            EndPage = startPage,
                            SortOrder = sort++,
                            CreatedAtUtc = DateTime.UtcNow
                        });
                    }
                }

                // 2. Agar Outlines nahi mile to PDF content stream text se headings/remedies/chapters nikaalein
                if (extractedItems.Count == 0)
                {
                    int sort = 1;
                    for (int p = 0; p < doc.PageCount; p++)
                    {
                        cancellationToken.ThrowIfCancellationRequested();
                        int pageNum = p + 1;
                        string pageText = ExtractReadableTextFromPage(doc.Pages[p]);

                        if (string.IsNullOrWhiteSpace(pageText)) continue;

                        var lines = pageText.Split('\n', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
                        foreach (var rawLine in lines)
                        {
                            string line = Regex.Replace(rawLine, @"\s+", " ").Trim();
                            if (line.Length < 3 || line.Length > 75) continue;
                            if (IsWatermarkOrNoise(line)) continue;

                            if (ChapterRegex.IsMatch(line))
                            {
                                extractedItems.Add(new BookContentItem
                                {
                                    BookId = bookId,
                                    ItemType = "chapter",
                                    Title = CleanTitle(line),
                                    ParentTitle = null,
                                    StartPage = pageNum,
                                    EndPage = pageNum,
                                    SortOrder = sort++,
                                    CreatedAtUtc = DateTime.UtcNow
                                });
                            }
                            else if (IsLikelyRemedy(line))
                            {
                                extractedItems.Add(new BookContentItem
                                {
                                    BookId = bookId,
                                    ItemType = "remedy",
                                    Title = CleanTitle(line),
                                    ParentTitle = "Remedies",
                                    StartPage = pageNum,
                                    EndPage = pageNum,
                                    SortOrder = sort++,
                                    CreatedAtUtc = DateTime.UtcNow
                                });
                            }
                        }
                    }
                }
            }

            // 3. Agar PDF scanned/image-only hai ya koi heading nahi mili, to Content section create karein
            if (extractedItems.Count == 0)
            {
                extractedItems.Add(new BookContentItem
                {
                    BookId = bookId,
                    ItemType = "content",
                    Title = string.IsNullOrWhiteSpace(bookTitle) ? "Full Book Content" : $"{bookTitle.Trim()} - Content",
                    ParentTitle = null,
                    StartPage = 1,
                    EndPage = totalPages,
                    SortOrder = 1,
                    CreatedAtUtc = DateTime.UtcNow
                });
            }
            else
            {
                // EndPage calculate karein next item ke StartPage se pehle tak
                for (int i = 0; i < extractedItems.Count; i++)
                {
                    int nextStart = (i + 1 < extractedItems.Count)
                        ? extractedItems[i + 1].StartPage
                        : totalPages;
                    extractedItems[i].EndPage = Math.Max(extractedItems[i].StartPage, Math.Min(totalPages, Math.Max(extractedItems[i].StartPage, nextStart - 1)));
                }
            }

            var distinctItems = extractedItems
                .GroupBy(x => new { x.ItemType, x.Title, x.StartPage })
                .Select(g => g.First())
                .ToList();

            var existingItems = await _dbContext.BookContentItems
                .Where(x => x.BookId == bookId)
                .ToListAsync(cancellationToken);

            if (existingItems.Count > 0)
            {
                _dbContext.BookContentItems.RemoveRange(existingItems);
            }

            await _dbContext.BookContentItems.AddRangeAsync(distinctItems, cancellationToken);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return distinctItems.Count;
        }

        private static string DetectItemType(string title)
        {
            if (ChapterRegex.IsMatch(title)) return "chapter";
            if (title.Equals(title.ToUpperInvariant()) && title.Length >= 3 && title.Length <= 50) return "remedy";
            return "content";
        }

        private static bool IsLikelyRemedy(string line)
        {
            if (!RemedyLineRegex.IsMatch(line)) return false;
            int words = line.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
            return words is >= 1 and <= 5;
        }

        private static bool IsWatermarkOrNoise(string line)
        {
            if (line.Contains('@') || line.Contains("15/12/2026")) return true;
            foreach (var token in NoiseTokens)
            {
                if (line.Contains(token, StringComparison.OrdinalIgnoreCase)) return true;
            }
            return false;
        }

        private static string CleanTitle(string text)
        {
            var cleaned = Regex.Replace(text, @"\s+", " ").Trim();
            if (cleaned.Equals(cleaned.ToUpperInvariant()) && cleaned.Length > 1)
            {
                return System.Globalization.CultureInfo.InvariantCulture.TextInfo
                    .ToTitleCase(cleaned.ToLowerInvariant());
            }
            return cleaned;
        }

        private static string ExtractReadableTextFromPage(PdfPage page)
        {
            if (page.Contents == null || page.Contents.Elements.Count == 0)
                return string.Empty;

            var sb = new StringBuilder();
            for (int i = 0; i < page.Contents.Elements.Count; i++)
            {
                var item = page.Contents.Elements.GetObject(i) as PdfSharpCore.Pdf.PdfDictionary;
                if (item?.Stream?.Value == null) continue;

                string raw = Encoding.Latin1.GetString(item.Stream.Value);
                foreach (Match m in Regex.Matches(raw, @"\(([^()\\]*(?:\\.[^()\\]*)*)\)"))
                {
                    string token = m.Groups[1].Value
                        .Replace(@"\(", "(")
                        .Replace(@"\)", ")")
                        .Replace(@"\\", @"\");
                    if (!string.IsNullOrWhiteSpace(token))
                        sb.AppendLine(token);
                }
            }
            return sb.ToString();
        }

        private static int FindDestinationPageIndex(PdfDocument doc, object destination)
        {
            if (destination == null || doc == null)
                return -1;

            if (destination is PdfPage destPage)
            {
                for (int i = 0; i < doc.PageCount; i++)
                {
                    if (ReferenceEquals(doc.Pages[i], destPage))
                        return i;
                }
            }

            if (destination is PdfSharpCore.Pdf.Advanced.PdfReference destRef)
            {
                for (int i = 0; i < doc.PageCount; i++)
                {
                    var pageRef = PdfSharpCore.Pdf.Advanced.PdfInternals.GetReference(doc.Pages[i]);
                    if (pageRef != null && ReferenceEquals(pageRef, destRef))
                        return i;
                }
            }

            return -1;
        }
    }
}