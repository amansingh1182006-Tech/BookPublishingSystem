using System;
using System.Collections.Generic;
using System.Text;

namespace Domain.Entities
{
    public class BookContentItem
    {
        public int Id { get; set; }
        public Guid BookId { get; set; }

        // "Remedy" ya "Chapter"
        public string ItemType { get; set; } = "Chapter";
        public string Title { get; set; } = string.Empty;
        public string? ParentTitle { get; set; }

        // 1-based original PDF page range
        public int StartPage { get; set; }
        public int EndPage { get; set; }
        public int SortOrder { get; set; }

        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    }
}
