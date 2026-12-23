using System;
using System.Collections.Generic;

namespace Application.DTOs
{
    public class BookRemedyEntryDto
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? ShortCode { get; set; }
        public string ItemType { get; set; } = "Remedy";
        public int PageNumber { get; set; }
        public int EndPage { get; set; }
        public string? ChunkTable { get; set; }
    }

    public class BookSearchMatchDto
    {
        public int PageNumber { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Source { get; set; } = "Text"; // Remedy | Heading | Text
        public string Snippet { get; set; } = string.Empty;
        public string? ChunkTable { get; set; }
    }

    public class BookIndexResponseDto
    {
        public Guid BookId { get; set; }
        public string ItemNo { get; set; } = string.Empty;
        public int TotalPages { get; set; }
        public List<BookRemedyEntryDto> Remedies { get; set; } = new();
    }
}