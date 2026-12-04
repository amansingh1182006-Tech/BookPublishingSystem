using System;
using System.Collections.Generic;

namespace Application.DTOs
{
    public class UpsertCustomerProfileDto
    {
        public Guid Id { get; set; }
        public string CustId { get; set; } = string.Empty;
        public string CustName { get; set; } = string.Empty;
        public string MobileNo { get; set; } = string.Empty;
        public string? MobileNumber { get; set; }
        public string? PhoneNumber { get; set; }
        public string EmailId { get; set; } = string.Empty;

        
        public string Country { get; set; } = "India";
        public string UserCategory { get; set; } = "Homeopathy Student";
        public string? Qualification { get; set; }
        public string? InstitutionName { get; set; }
        public List<string>? AreasOfInterest { get; set; }

        
        public string Address1 { get; set; } = string.Empty;
        public string? Address2 { get; set; }
        public string State { get; set; } = string.Empty;
        public string PostalCode { get; set; } = string.Empty;
        public string? Landmark { get; set; }

        
        public string UserId { get; set; } = string.Empty;
        public Guid? BookId { get; set; }
        public bool? IsProfileCompleted { get; set; }
    }
}