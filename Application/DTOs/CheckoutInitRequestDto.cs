using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace Application.DTOs
{
    public class CheckoutInitRequestDto
    {
        public Guid? PlanId { get; set; }
        public string? BillingCycle { get; set; } // "Monthly" or "Annually"
    }

    public class PrepareOrderReviewDto
    {
        [Required]
        public Guid PlanId { get; set; }

        [Required, MaxLength(150)]
        public string FullName { get; set; } = string.Empty;

        [Required, EmailAddress, MaxLength(150)]
        public string Email { get; set; } = string.Empty;

        [Required, MaxLength(25)]
        public string MobileNumber { get; set; } = string.Empty;

        [Required, MaxLength(40)]
        public string PaymentMethod { get; set; } = "Card"; // Card | UPI | NetBanking

        public Guid? SavedPaymentMethodId { get; set; }
        public bool SavePaymentMethod { get; set; } = false;
        public bool EnableAutoRenewal { get; set; } = false;
        public bool RecurringConsentAccepted { get; set; } = false;
        public bool TermsAccepted { get; set; } = false;

        // Safe tokenized / non-sensitive display metadata only (NO raw card PAN or CVV)
        [MaxLength(100)]
        public string? GatewayPaymentToken { get; set; }
        [MaxLength(100)]
        public string? PaymentProvider { get; set; }
        [MaxLength(20)]
        public string? Last4Digits { get; set; }
        [MaxLength(150)]
        public string? MaskedIdentifier { get; set; }

        public List<Guid>? SelectedBookIds { get; set; }
    }

    public class ConfirmSubscriptionPaymentDto
    {
        [Required]
        public string OrderReferenceId { get; set; } = string.Empty;

        // Optional gateway response / simulation flag ("Success" | "Failed" | "Pending")
        public string? GatewayOutcome { get; set; }
        public string? GatewayPaymentId { get; set; }
        public string? FailureReason { get; set; }
        public List<Guid>? SelectedBookIds { get; set; }
    }

    public class ToggleAutoRenewalDto
    {
        public bool EnableAutoRenewal { get; set; }
        public bool RecurringConsentAccepted { get; set; }
    }

    public class ChangeSubscriptionPlanDto
    {
        [Required]
        public Guid NewPlanId { get; set; }
        public bool? EnableAutoRenewal { get; set; }
    }
}