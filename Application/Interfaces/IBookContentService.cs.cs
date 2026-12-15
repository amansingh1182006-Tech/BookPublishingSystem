using Application.DTOs;
using System;
using System.Collections.Generic;
using System.Text;

namespace Application.Interfaces
{
    public interface IBookContentService
    {
        Task<BookContentListResponseDto> GetBookContentsAsync(
            Guid bookId,
            string? type = null,
            string? search = null,
            CancellationToken cancellationToken = default);

        Task<BookContentItemDto?> GetContentItemByIdAsync(
            Guid bookId,
            int itemId,
            CancellationToken cancellationToken = default);

        Task<byte[]?> ExtractItemPdfAsync(
            Guid bookId,
            int itemId,
            Func<Guid, CancellationToken, Task<byte[]?>> fullReorderedPdfProvider,
            CancellationToken cancellationToken = default);
    }
}
