using BookPublishingSystem.Domain.Entities;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.Content;
using PdfSharpCore.Pdf.Content.Objects;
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
            @"^(CHAPTER\s+[\divxlcdm]+|CH\.\s*[\divxlcdm]+|PART\s+[\divxlcdm]+|SECTION\s+[\divxlcdm]+|UNIT\s+[\divxlcdm]+|INTRODUCTION|PREFACE|CONTENTS|TABLE\s+OF\s+CONTENTS|MATERIA\s+MEDICA|REPERTORY|INDEX|APPENDIX)\b.*$",
            RegexOptions.Compiled | RegexOptions.IgnoreCase);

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
            int sortOrder = 1;

            if (pdfBytes != null && pdfBytes.Length > 0)
            {
                using var ms = new MemoryStream(pdfBytes);
                using var doc = PdfReader.Open(ms, PdfDocumentOpenMode.Import);
                totalPages = Math.Max(1, doc.PageCount);

                
                if (doc.Outlines != null && doc.Outlines.Count > 0)
                {
                    foreach (var outline in doc.Outlines)
                    {
                        cancellationToken.ThrowIfCancellationRequested();
                        string rawTitle = CleanExtractedTitle(outline.Title ?? string.Empty);
                        if (string.IsNullOrWhiteSpace(rawTitle) || IsWatermarkOrNoise(rawTitle))
                            continue;

                        int startPage = 1;
                        if (outline.DestinationPage != null)
                        {
                            int pageIndex = FindDestinationPageIndex(doc, outline.DestinationPage);
                            if (pageIndex >= 0) startPage = Math.Min(totalPages, pageIndex + 1);
                        }

                        string itemType = ClassifyItemType(rawTitle);
                        extractedItems.Add(new BookContentItem
                        {
                            BookId = bookId,
                            ItemType = itemType,
                            Title = CleanTitle(rawTitle),
                            ParentTitle = itemType == "remedy" ? "Remedies" : null,
                            StartPage = startPage,
                            EndPage = startPage,
                            SortOrder = sortOrder++,
                            CreatedAtUtc = DateTime.UtcNow
                        });
                    }
                }

                
                if (extractedItems.Count == 0)
                {
                    for (int p = 0; p < doc.PageCount; p++)
                    {
                        cancellationToken.ThrowIfCancellationRequested();
                        int pageNum = p + 1;
                        string pageText = ExtractTextFromPdfPage(doc.Pages[p]);
                        if (string.IsNullOrWhiteSpace(pageText))
                            continue;

                        var lines = pageText
                            .Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries)
                            .Select(l => CleanExtractedTitle(l))
                            .Where(l => !string.IsNullOrWhiteSpace(l))
                            .ToList();

                        foreach (var line in lines)
                        {
                            if (IsWatermarkOrNoise(line))
                                continue;

                            if (IsLikelyHeadingOrRemedy(line))
                            {
                                string itemType = ClassifyItemType(line);

                                bool isDuplicate = extractedItems.Any(x =>
                                    string.Equals(x.Title, CleanTitle(line), StringComparison.OrdinalIgnoreCase) &&
                                    Math.Abs(x.StartPage - pageNum) <= 1);

                                if (!isDuplicate)
                                {
                                    extractedItems.Add(new BookContentItem
                                    {
                                        BookId = bookId,
                                        ItemType = itemType,
                                        Title = CleanTitle(line),
                                        ParentTitle = itemType == "remedy" ? "Remedies" : null,
                                        StartPage = pageNum,
                                        EndPage = pageNum,
                                        SortOrder = sortOrder++,
                                        CreatedAtUtc = DateTime.UtcNow
                                    });
                                }
                            }
                        }
                    }
                }
            }

            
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
                for (int i = 0; i < extractedItems.Count; i++)
                {
                    int nextStart = (i + 1 < extractedItems.Count) ? extractedItems[i + 1].StartPage : totalPages + 1;
                    extractedItems[i].EndPage = Math.Max(
                        extractedItems[i].StartPage,
                        Math.Min(totalPages, nextStart - 1));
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

            if (distinctItems.Count > 0)
            {
                await _dbContext.BookContentItems.AddRangeAsync(distinctItems, cancellationToken);
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return distinctItems.Count;
        }

        private static string ClassifyItemType(string title)
        {
            if (ChapterRegex.IsMatch(title))
                return "chapter";

            var lower = title.ToLowerInvariant();
            if (Regex.IsMatch(lower, @"\b(chapter|ch\.|section|part|unit|appendix|introduction|index)\b"))
                return "chapter";

            if (Regex.IsMatch(lower, @"^[a-z][a-z\s\-\.']{2,45}$") && !lower.Contains("page"))
                return "remedy";

            return "content";
        }

        private static bool IsLikelyHeadingOrRemedy(string line)
        {
            if (line.Length < 3 || line.Length > 90)
                return false;
            if (Regex.IsMatch(line, @"^\d+$"))
                return false;
            if (ChapterRegex.IsMatch(line) || Regex.IsMatch(line, @"^(chapter|ch\.|section|part|unit)\s+[\divxlcdm]+", RegexOptions.IgnoreCase))
                return true;

            int letters = line.Count(char.IsLetter);
            if (letters < 3) return false;

            int upperCount = line.Count(char.IsUpper);
            double upperRatio = (double)upperCount / letters;
            return upperRatio >= 0.65;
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

        private static string CleanExtractedTitle(string input)
        {
            if (string.IsNullOrWhiteSpace(input)) return string.Empty;
            string cleaned = Regex.Replace(input, @"\s+", " ").Trim();
            return cleaned.Length > 140 ? cleaned[..140].Trim() : cleaned;
        }

        private static string CleanTitle(string text)
        {
            var cleaned = CleanExtractedTitle(text);
            if (cleaned.Equals(cleaned.ToUpperInvariant()) && cleaned.Length > 1)
            {
                return System.Globalization.CultureInfo.InvariantCulture.TextInfo
                    .ToTitleCase(cleaned.ToLowerInvariant());
            }
            return cleaned;
        }

        private static string ExtractTextFromPdfPage(PdfPage page)
        {
            try
            {
                var content = ContentReader.ReadContent(page);
                var sb = new StringBuilder();
                ExtractStrings(content, sb);
                return sb.ToString();
            }
            catch
            {
                return string.Empty;
            }
        }

        private static void ExtractStrings(CObject obj, StringBuilder sb)
        {
            switch (obj)
            {
                case CString cStr:
                    if (!string.IsNullOrWhiteSpace(cStr.Value))
                        sb.Append(cStr.Value);
                    break;
                case CArray cArr:
                    foreach (var item in cArr)
                        ExtractStrings(item, sb);
                    break;
                case CSequence cSeq:
                    foreach (var item in cSeq)
                        ExtractStrings(item, sb);
                    break;
                case COperator cOp:
                    string opName = cOp.OpCode.Name.ToString();
                    if (string.Equals(opName, "Tj", StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(opName, "TJ", StringComparison.OrdinalIgnoreCase))
                    {
                        foreach (var operand in cOp.Operands)
                            ExtractStrings(operand, sb);
                        sb.AppendLine();
                    }
                    break;
            }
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