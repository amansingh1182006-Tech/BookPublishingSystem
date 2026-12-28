using Application.DTOs;
using BookPublishingSystem.Domain.Entities;
using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Application.Interfaces
{
    public record BookOperationResult(
        bool Success,
        int StatusCode,
        string Message,
        Guid? BookId = null,
        string? Warning = null,
        List<string>? Errors = null,
        int? Count = null
    );

    public record PdfStreamResult(
        bool Success,
        int StatusCode,
        string? ErrorMessage = null,
        byte[]? Bytes = null,
        string? FileName = null,
        Guid? BookId = null,
        string? ItemNo = null,
        int TotalPages = 0
    );

    public interface IBookService
    {
        Task<BookOperationResult> UploadFullBookAsync(BookUploadDto dto, ApplicationUser currentUser);
        Task<BookOperationResult> BulkUploadGridAsync(BulkGridUploadRequest request, ApplicationUser currentUser);
        Task<(bool Success, int StatusCode, string? ErrorMessage, object? Books)> GetMyBooksAsync();
        Task<BookOperationResult> ApproveBookAsync(string id);
        Task<BookOperationResult> UpdateBookAsync(string id, BookUpdateDto dto);
        Task<BookOperationResult> DeleteBookAsync(string id);
        Task<PdfStreamResult> GetViewPdfAsync(string identifier);
        Task<PdfStreamResult> GetCompleteBookPdfAsync(string identifier);
        Task<BookOperationResult> SyncRemedyIndexAsync(string identifier, List<BookRemedyEntryDto> entries);
        Task<(bool Success, int StatusCode, string Message, object? Data)> GetReaderContentAsync(string identifier);
    }
}