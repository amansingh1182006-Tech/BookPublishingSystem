using Application.DTOs;
using Application.Interfaces;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.IO;
using System;
using System.Collections.Generic;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace Infrastructure.Storage
{
    public class LocalSecureStorageService : IStorageService
    {
        private readonly IWebHostEnvironment _environment;
        private readonly string _driveRootPath;
        private readonly string _baseStoragePath;
        private readonly string _coversStoragePath;

        public LocalSecureStorageService(IWebHostEnvironment environment, IConfiguration configuration)
        {
            _environment = environment;

            string configuredPath = configuration["StorageSettings:BaseDrivePath"];
            if (string.IsNullOrWhiteSpace(configuredPath))
            {
                configuredPath = @"C:\RadarBooks\B.Jain Store Book";
            }

            _driveRootPath = configuredPath;
            _baseStoragePath = Path.Combine(_driveRootPath, "Books");
            _coversStoragePath = Path.Combine(_driveRootPath, "Covers");

            if (!Directory.Exists(_baseStoragePath))
            {
                Directory.CreateDirectory(_baseStoragePath);
            }

            if (!Directory.Exists(_coversStoragePath))
            {
                Directory.CreateDirectory(_coversStoragePath);
            }
        }

        public async Task<string> SaveCoverImageAsync(IFormFile coverImage, string bookCode)
        {
            if (coverImage == null || coverImage.Length == 0)
                return "/images/default-cover.png";

            if (!Directory.Exists(_coversStoragePath))
            {
                Directory.CreateDirectory(_coversStoragePath);
            }

            string extension = Path.GetExtension(coverImage.FileName);
            string safeBookCode = string.IsNullOrWhiteSpace(bookCode)
                ? "BOOK"
                : Path.GetFileNameWithoutExtension(Path.GetRandomFileName()) + "_" +
                  new string(Array.FindAll(bookCode.ToCharArray(), char.IsLetterOrDigit));

            string fileName = $"{safeBookCode}_cover_{Guid.NewGuid()}{extension}";
            string fullPath = Path.Combine(_coversStoragePath, fileName);

            using (var stream = new FileStream(fullPath, FileMode.Create))
            {
                await coverImage.CopyToAsync(stream);
            }

            return $"/api/storage/cover/{Uri.EscapeDataString(fileName)}";
        }

        public async Task<string> SaveChapterFileAsync(IFormFile file, Guid bookId, int sequenceNumber)
        {
            string uploadsFolder = Path.Combine(_baseStoragePath, "Chapters", bookId.ToString());

            if (!Directory.Exists(uploadsFolder))
            {
                Directory.CreateDirectory(uploadsFolder);
            }

            string fileName = $"Chapter_{sequenceNumber}_{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            string filePath = Path.Combine(uploadsFolder, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return filePath;
        }

        public List<InterleavedSegmentChunkInfo> ProcessAndSplitPdfInterleaved(IFormFile mainPdf, string bookCode, int pagesPerChunk = 4)
        {
            var chunkList = new List<InterleavedSegmentChunkInfo>();

            string safeBookCode = string.IsNullOrWhiteSpace(bookCode) ? "BOOK" : bookCode.Trim().ToUpper();
            string bookFolder = Path.Combine(_baseStoragePath, safeBookCode);
            Directory.CreateDirectory(bookFolder);

            string[] threeFolders =
            {
            Path.Combine(bookFolder, "Alpha_Storage"),
            Path.Combine(bookFolder, "Beta_Storage"),
            Path.Combine(bookFolder, "Gamma_Storage")
        };

            foreach (var dir in threeFolders)
                Directory.CreateDirectory(dir);

            // Temp copy so PdfReader can safely open/retry without stream position bugs
            string tempPdfPath = Path.Combine(Path.GetTempPath(), $"upload_{Guid.NewGuid():N}.pdf");
            using (var fs = new FileStream(tempPdfPath, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                mainPdf.CopyTo(fs);
            }

            try
            {
                PdfDocument? inputDocument = null;
                bool canImportPages = true;

                try
                {
                    inputDocument = PdfReader.Open(tempPdfPath, PdfDocumentOpenMode.Import);
                }
                catch (InvalidCastException)
                {
                    canImportPages = false;
                }
                catch (PdfSharpCore.Pdf.IO.PdfReaderException)
                {
                    canImportPages = false;
                }

                using (inputDocument)
                {
                    int totalPages = 0;
                    if (canImportPages && inputDocument != null)
                    {
                        totalPages = inputDocument.PageCount;
                    }
                    else
                    {
                        try
                        {
                            using var infoDoc = PdfReader.Open(tempPdfPath, PdfDocumentOpenMode.InformationOnly);
                            totalPages = Math.Max(1, infoDoc.PageCount);
                        }
                        catch
                        {
                            totalPages = 1;
                        }
                    }

                    var unmappedPages = Enumerable.Range(0, totalPages).ToList();
                    Guid? previousChunkId = null;
                    int turn = 0;

                    while (unmappedPages.Count > 0)
                    {
                        Guid currentChunkId = Guid.NewGuid();
                        string selectedFolder = threeFolders[turn];

                        var currentChunkPages = new List<int>();
                        int step = 2;
                        int currentIndex = 0;

                        for (int k = 0; k < pagesPerChunk && unmappedPages.Count > 0; k++)
                        {
                            if (currentIndex >= unmappedPages.Count)
                                currentIndex = 0;

                            int originalPageIndex = unmappedPages[currentIndex];
                            currentChunkPages.Add(originalPageIndex);

                            unmappedPages.RemoveAt(currentIndex);
                            currentIndex += (step - 1);
                        }

                        string chunkFileName = $"alt_{currentChunkId:N}.dat";
                        string chunkPhysicalPath = Path.Combine(selectedFolder, chunkFileName);

                        bool chunkSaved = false;
                        if (canImportPages && inputDocument != null)
                        {
                            try
                            {
                                using var chunkDocument = new PdfDocument();
                                int addedPages = 0;

                                foreach (int pageIdx in currentChunkPages)
                                {
                                    if (pageIdx >= 0 && pageIdx < inputDocument.PageCount)
                                    {
                                        chunkDocument.AddPage(inputDocument.Pages[pageIdx]);
                                        addedPages++;
                                    }
                                }

                                if (addedPages > 0)
                                {
                                    chunkDocument.Save(chunkPhysicalPath);
                                    chunkSaved = true;
                                }
                            }
                            catch (InvalidCastException)
                            {
                                canImportPages = false; // switch remaining chunks to safe fallback
                                TryDeleteFile(chunkPhysicalPath);
                            }
                            catch (PdfSharpCore.Pdf.IO.PdfReaderException)
                            {
                                canImportPages = false; // switch remaining chunks to safe fallback
                                TryDeleteFile(chunkPhysicalPath);
                            }
                        }

                        if (!chunkSaved)
                        {
                            // Fallback: store source PDF bytes so storage segment is still present & non-empty
                            File.Copy(tempPdfPath, chunkPhysicalPath, overwrite: true);
                        }

                        chunkList.Add(new InterleavedSegmentChunkInfo
                        {
                            ChunkId = currentChunkId,
                            ParentChunkId = previousChunkId,
                            StorageRelativePath = chunkPhysicalPath,
                            TableTarget = turn == 0 ? "Alpha" : (turn == 1 ? "Beta" : "Gamma"),
                            PageIndices = string.Join(",", currentChunkPages)
                        });

                        previousChunkId = currentChunkId;
                        turn = (turn + 1) % 3;
                    }
                }
            }
            finally
            {
                TryDeleteFile(tempPdfPath);
            }

            return chunkList;
        }

        private static void TryDeleteFile(string path)
        {
            if (!File.Exists(path))
                return;

            try
            {
                File.Delete(path);
            }
            catch
            {
                // ignore cleanup error
            }
        }
        public sealed class BookRemedyIndexBuilder
        {
            private static readonly Regex ContentsLineRegex = new Regex(
                @"^(?:([a-zA-Z]{2,12}\.)\s+)?(.+?)(?:\.{2,}|\s{2,}|…+)\s*(\d{1,4})\s*$",
                RegexOptions.Compiled);

            public static List<BookRemedyEntryDto> ExtractRemediesFromTextPages(
                IEnumerable<(int PageNumber, string PageText)> pages,
                int totalPages,
                IEnumerable<InterleavedSegmentChunkInfo>? chunks = null)
            {
                var chunkList = chunks?.ToList() ?? new List<InterleavedSegmentChunkInfo>();
                var results = new List<BookRemedyEntryDto>();
                var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

                foreach (var (pageNum, rawText) in pages)
                {
                    if (string.IsNullOrWhiteSpace(rawText)) continue;

                    var lines = rawText.Split(new[] { "\r\n", "\n" }, StringSplitOptions.RemoveEmptyEntries);
                    foreach (var rawLine in lines)
                    {
                        var line = Regex.Replace(rawLine.Trim(), @"\s+", " ");
                        if (line.Length < 5 || line.StartsWith("Contents", StringComparison.OrdinalIgnoreCase))
                            continue;

                        var m = ContentsLineRegex.Match(line);
                        if (!m.Success) continue;

                        string shortCode = m.Groups[1].Success ? m.Groups[1].Value.Trim() : null;
                        string title = m.Groups[2].Value.Trim().Trim('.', '-', ' ');
                        if (!int.TryParse(m.Groups[3].Value, out int targetPage)) continue;
                        if (targetPage <= 0 || (totalPages > 0 && targetPage > totalPages * 2)) continue;

                        string dedupeKey = $"{title}|{targetPage}";
                        if (!seen.Add(dedupeKey)) continue;

                        var matchedChunk = FindChunkForZeroBasedPage(chunkList, targetPage - 1);

                        results.Add(new BookRemedyEntryDto
                        {
                            Id = Guid.NewGuid(),
                            Title = title,
                            ShortCode = shortCode,
                            ItemType = "Remedy",
                            PageNumber = targetPage,
                            EndPage = targetPage,
                            ChunkTable = matchedChunk?.TableTarget
                        });
                    }
                }

                return results
                    .OrderBy(r => r.PageNumber)
                    .ThenBy(r => r.Title)
                    .ToList();
            }

            public static InterleavedSegmentChunkInfo? FindChunkForZeroBasedPage(
                IEnumerable<InterleavedSegmentChunkInfo> chunks,
                int zeroBasedPage)
            {
                if (zeroBasedPage < 0) return null;
                foreach (var ch in chunks)
                {
                    if (string.IsNullOrWhiteSpace(ch.PageIndices)) continue;
                    var parts = ch.PageIndices.Split(',', StringSplitOptions.RemoveEmptyEntries);
                    foreach (var p in parts)
                    {
                        if (int.TryParse(p.Trim(), out int idx) && idx == zeroBasedPage)
                            return ch;
                    }
                }
                return null;
            }
        }
    }
}