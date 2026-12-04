using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using BookPublishingSystem.Domain.Enums;

namespace Web.Models;

public class RegisterViewModel
{
    [Required(ErrorMessage = "Full Name is required")]
    [StringLength(100, MinimumLength = 3)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email address is required")]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required")]
    [StringLength(100, MinimumLength = 8, ErrorMessage = "Password must be at least 8 characters long")]
    [DataType(DataType.Password)]
    public string Password { get; set; } = string.Empty;

    [Compare("Password", ErrorMessage = "Passwords do not match")]
    [DataType(DataType.Password)]
    public string ConfirmPassword { get; set; } = string.Empty;

    // Optional: supports international country codes
    [StringLength(30)]
    public string? MobileNumber { get; set; }

    // Mandatory: Worldwide Country
    [Required(ErrorMessage = "Country is required")]
    [StringLength(100)]
    public string Country { get; set; } = string.Empty;

    // Mandatory: Homeopathy Student | Homeopathic Practitioner | Faculty / Teacher | Researcher | Author / Publisher | Other
    [Required(ErrorMessage = "Please select who you are")]
    [StringLength(100)]
    public string UserCategory { get; set; } = "Homeopathy Student";

    // Mapped automatically from UserCategory if not explicitly passed
    [Required(ErrorMessage = "Role selection is required")]
    public SystemRole SelectedRole { get; set; } = SystemRole.Reader;

    // Optional post-login profile details
    public string? Qualification { get; set; }
    public string? InstitutionName { get; set; }
    public List<string>? AreasOfInterest { get; set; }
}

public class UpdateProfileDetailsDto
{
    public string? Qualification { get; set; }
    public string? InstitutionName { get; set; }
    public List<string>? AreasOfInterest { get; set; }
    public string? MobileNumber { get; set; }
    public string? Country { get; set; }
}