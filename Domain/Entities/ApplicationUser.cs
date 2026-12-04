using Microsoft.AspNetCore.Identity;

namespace BookPublishingSystem.Domain.Entities;

public class ApplicationUser : IdentityUser
{
    public string FullName { get; set; } = string.Empty;
    public string? Bio { get; set; } = string.Empty;
    public string? ProfilePicturePath { get; set; } = string.Empty;

    // Worldwide Registration Fields
    public string? MobileNumber { get; set; }
    public string Country { get; set; } = string.Empty;
    public string UserCategory { get; set; } = "Homeopathy Student";

    // Post-Login Optional Profile Details
    public string? Qualification { get; set; }
    public string? InstitutionName { get; set; }
    public string? AreasOfInterest { get; set; }
    public DateTime? ProfileCompletedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Book> AuthoredBooks { get; set; } = new List<Book>();
    public ICollection<Customer> Purchases { get; set; } = new List<Customer>();
}