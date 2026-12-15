using System;
using System.Collections.Generic;
using System.Text;

namespace Application.DTOs
{
    public sealed record BookContentItemDto(
    int Id,
    Guid BookId,
    string Title,
    string Type,
    string? ParentTitle,
    int StartPage,
    int EndPage,
    int SortOrder
);

    public sealed record BookContentListResponseDto(
        Guid BookId,
        string FilterType,
        int Count,
        IReadOnlyList<BookContentItemDto> Items
    );
}
