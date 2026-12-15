using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Application.DTOs;

using BookPublishingSystem.Infrastructure.Persistence;
using Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using PdfSharpCore.Pdf;
using PdfSharpCore.Pdf.IO;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace BookPublishingSystem.Infrastructure.Services;

public sealed class BookContentService : IBookContentService
{
    private readonly ApplicationDbContext _dbContext;

    public BookContentService(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<BookContentListResponseDto> GetBookContentsAsync(
        Guid bookId,
        string? type = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        string normalizedFilter = string.IsNullOrWhiteSpace(type) || type.Equals("all", StringComparison.OrdinalIgnoreCase)
            ? "all"
            : type.Trim().ToLowerInvariant();

        var query = _dbContext.BookContentItems
            .AsNoTracking()
            .Where(x => x.BookId == bookId);

        if (normalizedFilter != "all")
        {
            query = query.Where(x => x.ItemType != null && x.ItemType.ToLower() == normalizedFilter);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim().ToLower();
            query = query.Where(x =>
                x.Title.ToLower().Contains(term) ||
                (x.ParentTitle != null && x.ParentTitle.ToLower().Contains(term)));
        }

        List<BookContentItemDto> items = await query
            .OrderBy(x => x.SortOrder)
            .ThenBy(x => x.StartPage)
            .ThenBy(x => x.Id)
            .Select(x => new BookContentItemDto(
                x.Id,
                x.BookId,
                x.Title,
                x.ItemType.ToLower(),
                x.ParentTitle,
                x.StartPage,
                x.EndPage,
                x.SortOrder))
            .ToListAsync(cancellationToken);

        if (items.Count == 0)
        {
            items = await BuildLegacyDescriptionFallbackAsync(bookId, normalizedFilter, search, cancellationToken);
        }

        return new BookContentListResponseDto(
            BookId: bookId,
            FilterType: normalizedFilter,
            Count: items.Count,
            Items: items);
    }

    public async Task<BookContentItemDto?> GetContentItemByIdAsync(
        Guid bookId,
        int itemId,
        CancellationToken cancellationToken = default)
    {
        var entity = await _dbContext.BookContentItems
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.BookId == bookId && x.Id == itemId, cancellationToken);

        if (entity is null)
            return null;

        return new BookContentItemDto(
            entity.Id,
            entity.BookId,
            entity.Title,
            entity.ItemType.ToLower(),
            entity.ParentTitle,
            entity.StartPage,
            entity.EndPage,
            entity.SortOrder);
    }

    public async Task<byte[]?> ExtractItemPdfAsync(
        Guid bookId,
        int itemId,
        Func<Guid, CancellationToken, Task<byte[]?>> fullReorderedPdfProvider,
        CancellationToken cancellationToken = default)
    {
        BookContentItemDto? item = await GetContentItemByIdAsync(bookId, itemId, cancellationToken);
        if (item is null)
            return null;

        byte[]? fullPdfBytes = await fullReorderedPdfProvider(bookId, cancellationToken);
        if (fullPdfBytes is null || fullPdfBytes.Length == 0)
            return null;

        using var inputStream = new MemoryStream(fullPdfBytes);
        using var sourceDoc = PdfReader.Open(inputStream, PdfDocumentOpenMode.Import);

        int pageCount = sourceDoc.PageCount;
        if (pageCount <= 0)
            return null;

        int startIdx = Math.Clamp(item.StartPage - 1, 0, pageCount - 1);
        int endIdx = Math.Clamp(item.EndPage - 1, startIdx, pageCount - 1);

        using var outputDoc = new PdfDocument();
        for (int i = startIdx; i <= endIdx; i++)
        {
            outputDoc.AddPage(sourceDoc.Pages[i]);
        }

        using var outputStream = new MemoryStream();
        outputDoc.Save(outputStream, closeStream: false);
        return outputStream.ToArray();
    }

    private async Task<List<BookContentItemDto>> BuildLegacyDescriptionFallbackAsync(
        Guid bookId,
        string normalizedFilter,
        string? search,
        CancellationToken cancellationToken)
    {
        var book = await _dbContext.Books
            .AsNoTracking()
            .Where(b => b.Id == bookId)
            .Select(b => new { b.Id, b.Description, b.NoOfPages })
            .FirstOrDefaultAsync(cancellationToken);

        if (book is null || string.IsNullOrWhiteSpace(book.Description))
            return [];

        Match match = Regex.Match(book.Description, @"<!--CHAPTERS:(.*?)-->", RegexOptions.Singleline);
        if (!match.Success)
            return [];

        List<LegacyChapterNode>? nodes;
        try
        {
            nodes = JsonSerializer.Deserialize<List<LegacyChapterNode>>(
                match.Groups[1].Value,
                new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
        }
        catch
        {
            return [];
        }

        if (nodes is null || nodes.Count == 0)
            return [];

        int maxPage = book.NoOfPages > 0 ? book.NoOfPages : int.MaxValue;
        var list = new List<BookContentItemDto>(nodes.Count);

        for (int i = 0; i < nodes.Count; i++)
        {
            LegacyChapterNode node = nodes[i];
            int startPage = Math.Max(1, node.StartPage);
            int nextBoundary = i + 1 < nodes.Count ? Math.Max(startPage, nodes[i + 1].StartPage - 1) : maxPage;
            int endPage = node.EndPage > 0
                ? Math.Max(startPage, Math.Min(node.EndPage, maxPage))
                : Math.Max(startPage, nextBoundary);

            string itemType = string.IsNullOrWhiteSpace(node.Type) ? "chapter" : node.Type.Trim().ToLowerInvariant();
            string title = string.IsNullOrWhiteSpace(node.Title) ? $"Section {i + 1}" : node.Title.Trim();

            list.Add(new BookContentItemDto(
                Id: -(i + 1),
                BookId: bookId,
                Title: title,
                Type: itemType,
                ParentTitle: node.ParentTitle,
                StartPage: startPage,
                EndPage: endPage,
                SortOrder: i + 1));
        }

        if (normalizedFilter != "all")
            list = list.Where(x => x.Type == normalizedFilter).ToList();

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim();
            list = list.Where(x => x.Title.Contains(term, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        return list;
    }

    private sealed class LegacyChapterNode
    {
        public string? Title { get; set; }
        public string? Type { get; set; }
        public string? ParentTitle { get; set; }
        public int StartPage { get; set; }
        public int EndPage { get; set; }
    }

    // Type normalization helper in BookContentService:
    private static string NormalizeFilterType(string? type)
    {
        if (string.IsNullOrWhiteSpace(type)) return "all";
        return type.Trim().ToLowerInvariant() switch
        {
            "all" => "all",
            "remedy" or "remedies" => "remedy",
            "chapter" or "chapters" => "chapter",
            "content" or "contents" => "content",
            var other => other
        };
    }
}