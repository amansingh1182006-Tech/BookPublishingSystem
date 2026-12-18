using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using System;
using System.IO;

namespace Web.Controllers
{
    [Route("api/storage")]
    [ApiController]
    public class CoverStorageController : ControllerBase
    {
        private readonly string _coversFolder;

        public CoverStorageController(IConfiguration configuration)
        {
            string baseDrivePath = configuration["StorageSettings:BaseDrivePath"];
            if (string.IsNullOrWhiteSpace(baseDrivePath))
            {
                baseDrivePath = @"C:\RadarBooks\B.Jain Store Book";
            }

            _coversFolder = Path.GetFullPath(Path.Combine(baseDrivePath, "Covers"));
        }

        [HttpGet("cover/{fileName}")]
        [AllowAnonymous]
        public IActionResult GetCoverImage(string fileName)
        {
            if (string.IsNullOrWhiteSpace(fileName))
                return NotFound();

            string safeFileName = Path.GetFileName(Uri.UnescapeDataString(fileName));
            string fullPath = Path.GetFullPath(Path.Combine(_coversFolder, safeFileName));

            if (!fullPath.StartsWith(_coversFolder + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                return BadRequest("Invalid file path.");

            if (!System.IO.File.Exists(fullPath))
                return NotFound();

            string contentType = GetContentType(fullPath);
            return PhysicalFile(fullPath, contentType);
        }

        private static string GetContentType(string path)
        {
            return Path.GetExtension(path).ToLowerInvariant() switch
            {
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                ".webp" => "image/webp",
                ".gif" => "image/gif",
                _ => "application/octet-stream"
            };
        }
    }
}