using System;

namespace BookPublishingSystem.Domain.Entities
{
    public class BookRemedyIndex
    {
        public Guid Id { get; set; }
        public Guid BookId { get; set; }
        public string ItemNo { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string? ShortCode { get; set; }
        public string ItemType { get; set; } = "Remedy";
        public int PageNumber { get; set; }
        public int EndPage { get; set; }
        public string? ChunkTable { get; set; }
        public Guid? ChunkId { get; set; }
        public string? StoragePath { get; set; }
        public string? SearchText { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}