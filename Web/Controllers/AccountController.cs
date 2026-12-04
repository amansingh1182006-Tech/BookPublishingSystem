using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Text.Json;
using System.Threading.Tasks;
using BookPublishingSystem.Application.DTOs;
using BookPublishingSystem.Domain.Entities;
using BookPublishingSystem.Domain.Enums;
using Domain.Entities;
using Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Web.Models;

namespace Web.Controllers;

[ApiController]
[Route("api/[controller]")]
[IgnoreAntiforgeryToken]
public class AccountController : ControllerBase
{
    private static readonly HashSet<string> AllowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "Homeopathy Student",
        "Homeopathic Practitioner",
        "Faculty / Teacher",
        "Researcher",
        "Author / Publisher",
        "Other"
    };

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly RoleManager<ApplicationRole> _roleManager;
    private readonly ApplicationDbContext _dbContext;

    public AccountController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        RoleManager<ApplicationRole> roleManager,
        ApplicationDbContext dbContext)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _roleManager = roleManager;
        _dbContext = dbContext;
    }

    private static string ResolveIdentityRole(string userCategory, SystemRole selectedRole)
    {
        if (string.Equals(userCategory, "Author / Publisher", StringComparison.OrdinalIgnoreCase))
            return SystemRole.Author.ToString();

        return selectedRole == SystemRole.Author || selectedRole == SystemRole.Publisher
            ? selectedRole.ToString()
            : SystemRole.Reader.ToString();
    }

    private static List<string> ParseAreasOfInterest(string? rawValue)
    {
        if (string.IsNullOrWhiteSpace(rawValue))
            return new List<string>();

        try
        {
            var parsed = JsonSerializer.Deserialize<List<string>>(rawValue);
            if (parsed != null)
                return parsed.Where(x => !string.IsNullOrWhiteSpace(x)).Select(x => x.Trim()).ToList();
        }
        catch
        {
            // Fallback for comma-separated text
        }

        return rawValue
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .ToList();
    }

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterViewModel model)
    {
        if (model == null)
            return BadRequest(new { success = false, message = "Invalid request payload." });

        if (!ModelState.IsValid)
        {
            var err = string.Join(" ", ModelState.Values.SelectMany(v => v.Errors).Select(e => e.ErrorMessage));
            return BadRequest(new { success = false, message = string.IsNullOrWhiteSpace(err) ? "Validation failed." : err });
        }

        try
        {
            string email = model.Email.Trim();
            var existingUser = await _userManager.FindByEmailAsync(email);
            if (existingUser != null)
                return BadRequest(new { success = false, message = "Email is already registered." });

            string normalizedCategory = AllowedCategories.FirstOrDefault(
                c => string.Equals(c, model.UserCategory.Trim(), StringComparison.OrdinalIgnoreCase))
                ?? model.UserCategory.Trim();

            string cleanCountry = model.Country.Trim();
            string? cleanMobile = string.IsNullOrWhiteSpace(model.MobileNumber)
                ? null
                : model.MobileNumber.Trim();

            var cleanedInterests = (model.AreasOfInterest ?? new List<string>())
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Select(x => x.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            var user = new ApplicationUser
            {
                UserName = email,
                Email = email,
                FullName = model.FullName.Trim(),
                PhoneNumber = cleanMobile,
                MobileNumber = cleanMobile,
                Country = cleanCountry,
                UserCategory = normalizedCategory,
                Qualification = string.IsNullOrWhiteSpace(model.Qualification) ? null : model.Qualification.Trim(),
                InstitutionName = string.IsNullOrWhiteSpace(model.InstitutionName) ? null : model.InstitutionName.Trim(),
                AreasOfInterest = cleanedInterests.Count > 0 ? JsonSerializer.Serialize(cleanedInterests) : null,
                EmailConfirmed = true,
                CreatedAt = DateTime.UtcNow
            };

            var result = await _userManager.CreateAsync(user, model.Password);
            if (!result.Succeeded)
            {
                var identityErrs = string.Join(", ", result.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = identityErrs });
            }

            string roleName = ResolveIdentityRole(normalizedCategory, model.SelectedRole);
            if (!await _roleManager.RoleExistsAsync(roleName))
            {
                await _roleManager.CreateAsync(new ApplicationRole { Name = roleName });
            }
            await _userManager.AddToRoleAsync(user, roleName);

            if (roleName.Equals("Author", StringComparison.OrdinalIgnoreCase) ||
                roleName.Equals("Publisher", StringComparison.OrdinalIgnoreCase))
            {
                var authorMaster = new Author
                {
                    Id = Guid.NewGuid(),
                    AuthorName = user.FullName,
                    CreatedAt = DateTime.UtcNow
                };
                _dbContext.Authors.Add(authorMaster);
                await _dbContext.SaveChangesAsync();
            }
            else
            {
                var defaultBook = await _dbContext.Books.AsNoTracking().FirstOrDefaultAsync();
                if (defaultBook != null)
                {
                    string genCustId = $"CUST-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";
                    var customerMaster = new Customer
                    {
                        Id = Guid.NewGuid(),
                        CustId = genCustId,
                        CustName = user.FullName,
                        EmailId = email,
                        MobileNo = cleanMobile ?? "N/A",
                        Address1 = "Optional Profile Pending",
                        Address2 = string.Empty,
                        State = "N/A",
                        PostalCode = "000000",
                        Country = cleanCountry,
                        Landmark = normalizedCategory,
                        UserId = user.Id,
                        BookId = defaultBook.Id,
                        PlanType = "ProfileOnly",
                        AmountPaid = 0.00m,
                        TransactionId = "REGISTER-INIT",
                        PurchasedAt = DateTime.UtcNow,
                        CreatedAt = DateTime.UtcNow
                    };

                    _dbContext.Customers.Add(customerMaster);
                    await _dbContext.SaveChangesAsync();
                }
            }

            return Ok(new
            {
                success = true,
                message = "Registration successful! You can now sign in and optionally complete your profile details anytime.",
                email = user.Email,
                country = user.Country,
                userCategory = user.UserCategory
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Server error during registration.",
                detail = ex.InnerException?.Message ?? ex.Message
            });
        }
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginViewModel model)
    {
        if (model == null || !ModelState.IsValid)
            return BadRequest(new { success = false, message = "Email and password are required." });

        try
        {
            var user = await _userManager.FindByEmailAsync(model.Email.Trim());
            if (user == null)
                return Unauthorized(new { success = false, message = "Invalid email or password." });

            var result = await _signInManager.CheckPasswordSignInAsync(user, model.Password, false);
            if (!result.Succeeded)
                return Unauthorized(new { success = false, message = "Invalid email or password." });

            string newSessionToken = Guid.NewGuid().ToString();

            try
            {
                var activeSessions = await _dbContext.Set<UserSession>()
                    .Where(s => s.UserId == user.Id && s.IsActive)
                    .ToListAsync();

                foreach (var session in activeSessions)
                {
                    session.IsActive = false;
                }

                var newSession = new UserSession
                {
                    UserId = user.Id,
                    SessionToken = newSessionToken,
                    IpAddress = HttpContext.Connection.RemoteIpAddress?.ToString(),
                    LoginTime = DateTime.UtcNow,
                    LastActiveTime = DateTime.UtcNow,
                    IsActive = true
                };

                _dbContext.Set<UserSession>().Add(newSession);
                await _dbContext.SaveChangesAsync();
            }
            catch
            {
                _dbContext.ChangeTracker.Clear();
            }

            if (string.IsNullOrEmpty(user.SecurityStamp))
            {
                await _userManager.UpdateSecurityStampAsync(user);
            }

            var claims = new List<Claim>
            {
                new Claim("SessionToken", newSessionToken)
            };

            await _signInManager.SignInWithClaimsAsync(user, model.RememberMe, claims);

            var roles = await _userManager.GetRolesAsync(user);
            string redirectUrl = "/";

            if (roles.Contains("Admin"))
                redirectUrl = "/Admin/Dashboard";
            else if (roles.Contains("Author") || roles.Contains("Publisher"))
                redirectUrl = "/Author/Dashboard";

            var interests = ParseAreasOfInterest(user.AreasOfInterest);
            bool hasOptionalProfileDetails =
                !string.IsNullOrWhiteSpace(user.Qualification) ||
                !string.IsNullOrWhiteSpace(user.InstitutionName) ||
                interests.Count > 0;

            return Ok(new
            {
                success = true,
                message = "Login successful",
                userId = user.Id,
                email = user.Email,
                fullName = user.FullName,
                mobileNumber = user.MobileNumber,
                country = user.Country,
                userCategory = user.UserCategory,
                qualification = user.Qualification,
                institutionName = user.InstitutionName,
                areasOfInterest = interests,
                hasOptionalProfileDetails = hasOptionalProfileDetails,
                roles = roles,
                redirectUrl = redirectUrl,
                sessionToken = newSessionToken
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Server error during login.",
                detail = ex.InnerException?.Message ?? ex.Message
            });
        }
    }

    [AllowAnonymous]
    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentUser()
    {
        if (User.Identity == null || !User.Identity.IsAuthenticated)
            return Unauthorized(new { success = false, message = "Not logged in." });

        var user = await _userManager.GetUserAsync(User);
        if (user == null)
            return Unauthorized(new { success = false, message = "User not found." });

        var roles = await _userManager.GetRolesAsync(user);
        var interests = ParseAreasOfInterest(user.AreasOfInterest);

        return Ok(new
        {
            success = true,
            userId = user.Id,
            email = user.Email,
            fullName = user.FullName,
            mobileNumber = user.MobileNumber,
            country = user.Country,
            userCategory = user.UserCategory,
            qualification = user.Qualification,
            institutionName = user.InstitutionName,
            areasOfInterest = interests,
            profilePicturePath = user.ProfilePicturePath,
            roles = roles
        });
    }

    [Authorize]
    [HttpPut("profile-details")]
    [HttpPost("profile-details")]
    public async Task<IActionResult> UpdateOptionalProfileDetails([FromBody] UpdateProfileDetailsDto model)
    {
        if (model == null)
            return BadRequest(new { success = false, message = "Invalid profile payload." });

        try
        {
            var user = await _userManager.GetUserAsync(User);
            if (user == null)
                return Unauthorized(new { success = false, message = "User not found." });

            user.Qualification = string.IsNullOrWhiteSpace(model.Qualification)
                ? null
                : model.Qualification.Trim();

            user.InstitutionName = string.IsNullOrWhiteSpace(model.InstitutionName)
                ? null
                : model.InstitutionName.Trim();

            var cleanedInterests = (model.AreasOfInterest ?? new List<string>())
                .Where(x => !string.IsNullOrWhiteSpace(x))
                .Select(x => x.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            user.AreasOfInterest = cleanedInterests.Count > 0
                ? JsonSerializer.Serialize(cleanedInterests)
                : null;

            if (!string.IsNullOrWhiteSpace(model.MobileNumber))
            {
                user.MobileNumber = model.MobileNumber.Trim();
                user.PhoneNumber = model.MobileNumber.Trim();
            }

            if (!string.IsNullOrWhiteSpace(model.Country))
            {
                user.Country = model.Country.Trim();
            }

            user.ProfileCompletedAt = DateTime.UtcNow;

            var updateResult = await _userManager.UpdateAsync(user);
            if (!updateResult.Succeeded)
            {
                var errs = string.Join(", ", updateResult.Errors.Select(e => e.Description));
                return BadRequest(new { success = false, message = errs });
            }

            return Ok(new
            {
                success = true,
                message = "Profile details saved successfully.",
                qualification = user.Qualification,
                institutionName = user.InstitutionName,
                areasOfInterest = cleanedInterests,
                mobileNumber = user.MobileNumber,
                country = user.Country
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Error updating profile details.",
                detail = ex.InnerException?.Message ?? ex.Message
            });
        }
    }

    [AllowAnonymous]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto model)
    {
        if (model == null ||
            string.IsNullOrWhiteSpace(model.Email) ||
            string.IsNullOrWhiteSpace(model.NewPassword) ||
            string.IsNullOrWhiteSpace(model.ConfirmPassword))
        {
            return BadRequest(new { success = false, message = "Email, New Password aur Confirm Password is required." });
        }

        if (model.NewPassword.Trim() != model.ConfirmPassword.Trim())
        {
            return BadRequest(new { success = false, message = "New Password and Confirm Password do not match." });
        }

        try
        {
            var user = await _userManager.FindByEmailAsync(model.Email.Trim());
            if (user == null)
            {
                return NotFound(new { success = false, message = "No account registered with this email." });
            }

            var resetToken = await _userManager.GeneratePasswordResetTokenAsync(user);
            var result = await _userManager.ResetPasswordAsync(user, resetToken, model.NewPassword.Trim());

            if (result.Succeeded)
            {
                await _userManager.UpdateSecurityStampAsync(user);
                return Ok(new { success = true, message = "Password successfully reset! Please login using your new password." });
            }

            var errorMessages = string.Join(", ", result.Errors.Select(e => e.Description));
            return BadRequest(new { success = false, message = errorMessages });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new
            {
                success = false,
                message = "Error resetting password.",
                detail = ex.InnerException?.Message ?? ex.Message
            });
        }
    }

    [Authorize]
    [HttpGet("profile")]
    public async Task<IActionResult> GetUserProfile()
    {
        try
        {
            var user = await _userManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var roles = await _userManager.GetRolesAsync(user);
            var mainRole = roles.FirstOrDefault() ?? "Reader";
            var interests = ParseAreasOfInterest(user.AreasOfInterest);

            object? roleDetails = null;

            if (mainRole == "Admin")
            {
                var allUsers = await _dbContext.Users
                    .AsNoTracking()
                    .Select(u => new
                    {
                        u.Id,
                        u.FullName,
                        u.Email,
                        u.Country,
                        u.UserCategory,
                        u.CreatedAt
                    })
                    .ToListAsync();

                var allPurchases = await _dbContext.Customers
                    .AsNoTracking()
                    .Where(p => p.AmountPaid > 0)
                    .Select(p => new
                    {
                        p.Id,
                        p.CustId,
                        p.CustName,
                        p.MobileNo,
                        p.Country,
                        p.TransactionId,
                        p.AmountPaid,
                        p.PurchasedAt,
                        UserEmail = p.User != null ? p.User.Email : p.EmailId,
                        BookDetails = p.Book != null ? new
                        {
                            p.Book.ItemNo,
                            p.Book.ISBN,
                            p.Book.ItemName,
                            Title = p.Book.ItemName,
                            p.Book.Price
                        } : null
                    })
                    .ToListAsync();

                roleDetails = new
                {
                    totalUsersCount = allUsers.Count,
                    totalPurchasesCount = allPurchases.Count,
                    totalRevenue = allPurchases.Sum(p => p.AmountPaid),
                    users = allUsers,
                    purchases = allPurchases
                };
            }
            else if (mainRole == "Author" || mainRole == "Publisher")
            {
                var myBooks = await _dbContext.Books
                    .AsNoTracking()
                    .Where(b => b.AuthorId == user.Id)
                    .Select(b => new
                    {
                        b.Id,
                        b.ItemNo,
                        b.ISBN,
                        b.ItemName,
                        Title = b.ItemName,
                        b.CategoryCode,
                        b.NoOfPages,
                        AuthorName = b.AuthorMaster != null ? b.AuthorMaster.AuthorName : "Official Publisher",
                        b.Language,
                        b.Description,
                        b.Price,
                        b.IsPublished,
                        b.CreatedAt
                    }).ToListAsync();

                roleDetails = new
                {
                    publishedBooksCount = myBooks.Count(b => b.IsPublished),
                    draftBooksCount = myBooks.Count(b => !b.IsPublished),
                    books = myBooks
                };
            }
            else if (mainRole == "Reader")
            {
                var myPurchases = await _dbContext.Customers
                    .AsNoTracking()
                    .Where(p => p.UserId == user.Id && p.AmountPaid > 0)
                    .Select(p => new
                    {
                        p.BookId,
                        bookTitle = p.Book != null ? p.Book.ItemName : "",
                        bookItemName = p.Book != null ? p.Book.ItemName : "",
                        p.AmountPaid,
                        p.PurchasedAt,
                        p.TransactionId
                    }).ToListAsync();

                roleDetails = new
                {
                    totalPurchased = myPurchases.Count,
                    purchases = myPurchases
                };
            }

            return Ok(new
            {
                success = true,
                userId = user.Id,
                email = user.Email,
                fullName = user.FullName,
                mobileNumber = user.MobileNumber,
                country = user.Country,
                userCategory = user.UserCategory,
                qualification = user.Qualification,
                institutionName = user.InstitutionName,
                areasOfInterest = interests,
                bio = user.Bio,
                profilePicturePath = user.ProfilePicturePath,
                roles = roles,
                primaryRole = mainRole,
                details = roleDetails
            });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { success = false, message = "Error loading profile.", detail = ex.Message });
        }
    }

    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        try
        {
            if (User.Identity?.IsAuthenticated == true)
            {
                var userId = _userManager.GetUserId(User);
                var tokenClaim = User.FindFirstValue("SessionToken");

                if (!string.IsNullOrEmpty(userId) && !string.IsNullOrEmpty(tokenClaim))
                {
                    var currentSession = await _dbContext.Set<UserSession>()
                        .FirstOrDefaultAsync(s => s.UserId == userId && s.SessionToken == tokenClaim);

                    if (currentSession != null)
                    {
                        currentSession.IsActive = false;
                        await _dbContext.SaveChangesAsync();
                    }
                }
            }
        }
        catch
        {
            _dbContext.ChangeTracker.Clear();
        }

        await _signInManager.SignOutAsync();
        return Ok(new { success = true, message = "Logout successful" });
    }
}