using Application.DTOs;
using Application.Interfaces;
using BookPublishingSystem.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Web.Areas.Author.Controllers
{
    [Area("Author")]
    [Authorize(Roles = "Author,Publisher,Admin")]
    [Route("api/author/[controller]")]
    [ApiController]
    public class BookController : ControllerBase
    {
        private readonly IBookService _bookService;
        private readonly UserManager<ApplicationUser> _userManager;

        public BookController(IBookService bookService, UserManager<ApplicationUser> userManager)
        {
            _bookService = bookService;
            _userManager = userManager;
        }

        [HttpPost("upload-full-book")]
        public async Task<IActionResult> UploadFullBook([FromForm] BookUploadDto dto)
        {
            var currentUser = await _userManager.GetUserAsync(User);
            if (currentUser == null) return Unauthorized(new { message = "Session expired." });

            var result = await _bookService.UploadFullBookAsync(dto, currentUser);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { message = result.Message });

            return Ok(new
            {
                success = true,
                warning = result.Warning,
                message = result.Message,
                bookId = result.BookId
            });
        }

        [HttpPost("bulk-upload-grid")]
        public async Task<IActionResult> BulkUploadGrid([FromForm] BulkGridUploadRequest request)
        {
            if (request == null || request.Books == null || request.Books.Count == 0)
                return BadRequest(new { success = false, message = "This is not Provide any book of data." });

            var currentUser = await _userManager.GetUserAsync(User);
            if (currentUser == null)
                return Unauthorized(new { success = false, message = "Session is expire." });

            var result = await _bookService.BulkUploadGridAsync(request, currentUser);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { success = false, message = result.Message });

            return Ok(new
            {
                success = true,
                message = result.Message,
                errors = result.Errors
            });
        }

        [HttpGet("my-books")]
        public async Task<IActionResult> GetMyBooks()
        {
            var result = await _bookService.GetMyBooksAsync();
            if (!result.Success)
                return StatusCode(result.StatusCode, new { message = result.ErrorMessage });

            return Ok(result.Books);
        }

        [HttpPost("approve-book/{id}")]
        public async Task<IActionResult> ApproveBook(string id)
        {
            var result = await _bookService.ApproveBookAsync(id);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { success = false, message = result.Message });

            return Ok(new { success = true, message = result.Message });
        }

        [HttpPut("update-book/{id}")]
        [HttpPost("update-book/{id}")]
        public async Task<IActionResult> UpdateBook(string id, [FromForm] BookUpdateDto dto)
        {
            var result = await _bookService.UpdateBookAsync(id, dto);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { success = false, message = result.Message });

            return Ok(new
            {
                success = true,
                message = result.Message,
                warning = result.Warning,
                bookId = result.BookId
            });
        }

        [HttpDelete("delete-book/{id}")]
        [HttpPost("delete-book/{id}")]
        [HttpDelete("delete/{id}")]
        [HttpPost("delete/{id}")]
        public async Task<IActionResult> DeleteBook([FromRoute] string id)
        {
            var result = await _bookService.DeleteBookAsync(id);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { success = false, message = result.Message });

            return Ok(new { success = true, message = result.Message });
        }

        [HttpGet("view-pdf/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> ViewPdf(string identifier)
        {
            var result = await _bookService.GetViewPdfAsync(identifier);
            if (!result.Success || result.Bytes == null)
                return StatusCode(result.StatusCode, result.ErrorMessage);

            return File(result.Bytes, "application/pdf");
        }

        [HttpGet("complete-pdf/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetCompleteBookPdf(string identifier)
        {
            var result = await _bookService.GetCompleteBookPdfAsync(identifier);
            if (!result.Success || result.Bytes == null)
                return StatusCode(result.StatusCode, new { message = result.ErrorMessage });

            Response.Headers["X-Book-Id"] = result.BookId?.ToString() ?? string.Empty;
            Response.Headers["X-Item-No"] = result.ItemNo ?? string.Empty;
            Response.Headers["X-Total-Pages"] = result.TotalPages.ToString();
            Response.Headers["Content-Disposition"] = $"inline; filename=\"{result.FileName}\"";

            return File(result.Bytes, "application/pdf");
        }

        [HttpPost("sync-remedy-index/{identifier}")]
        public async Task<IActionResult> SyncRemedyIndex(string identifier, [FromBody] List<BookRemedyEntryDto> entries)
        {
            var result = await _bookService.SyncRemedyIndexAsync(identifier, entries);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { success = false, message = result.Message });

            return Ok(new { success = true, count = result.Count ?? 0 });
        }
        [HttpGet("reader-content/{identifier}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetReaderContent(string identifier)
        {
            var result = await _bookService.GetReaderContentAsync(identifier);
            if (!result.Success)
                return StatusCode(result.StatusCode, new { message = result.Message });

            return Ok(result.Data);
        }
    }
}