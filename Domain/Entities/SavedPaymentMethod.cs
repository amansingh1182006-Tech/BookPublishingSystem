using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Domain.Entities
{
    public class SavedPaymentMethod
    {
        [Key]
        public Guid Id { get; set; }

        [Required, MaxLength(450)]
        public string UserId { get; set; } = string.Empty;

        [Required, MaxLength(40)]
        public string PaymentMethodType { get; set; } = "Card"; // Card | UPI | NetBanking

        [MaxLength(100)]
        public string? GatewayToken { get; set; } // Never store raw card or CVV

        [MaxLength(100)]
        public string? ProviderName { get; set; } // Visa, Mastercard, UPI, Razorpay, etc.

        [MaxLength(20)]
        public string? Last4Digits { get; set; } // e.g., "4242"

        [MaxLength(150)]
        public string? MaskedIdentifier { get; set; } // e.g., "•••• 4242" or "aman@upi"

        public int? ExpiryMonth { get; set; }
        public int? ExpiryYear { get; set; }

        public bool IsDefault { get; set; } = true;
        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class SubscriptionOrderIntent
    {
        [Key]
        public Guid Id { get; set; }

        [Required, MaxLength(100)]
        public string OrderReferenceId { get; set; } = string.Empty;

        [Required, MaxLength(450)]
        public string UserId { get; set; } = string.Empty;

        public Guid PlanId { get; set; }

        [MaxLength(150)]
        public string PlanName { get; set; } = string.Empty;

        [MaxLength(50)]
        public string BillingFrequency { get; set; } = "Monthly"; // Monthly | Annually

        public int ValidityInDays { get; set; } = 30;

        [Column(TypeName = "decimal(18,2)")]
        public decimal BaseAmount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal GstPercentage { get; set; } = 18m;

        [Column(TypeName = "decimal(18,2)")]
        public decimal GstAmount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal FinalPayableAmount { get; set; }

        [MaxLength(40)]
        public string SelectedPaymentMethod { get; set; } = "Card";

        public Guid? SavedPaymentMethodId { get; set; }
        public bool SavePaymentMethod { get; set; }
        public bool EnableAutoRenewal { get; set; }
        public bool RecurringConsentAccepted { get; set; }
        public bool TermsAccepted { get; set; }

        [MaxLength(40)]
        public string Status { get; set; } = "ReviewPending"; // ReviewPending | PaymentPending | PaymentFailed | Completed

        [MaxLength(300)]
        public string? FailureReason { get; set; }

        public DateTime PreviewStartDate { get; set; }
        public DateTime PreviewNextRenewalDate { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? CompletedAt { get; set; }
    }

    public class SubscriptionPaymentTransaction
    {
        [Key]
        public Guid Id { get; set; }

        [Required, MaxLength(120)]
        public string TransactionId { get; set; } = string.Empty;

        [Required, MaxLength(100)]
        public string OrderReferenceId { get; set; } = string.Empty;

        [Required, MaxLength(450)]
        public string UserId { get; set; } = string.Empty;

        public Guid PlanId { get; set; }

        [MaxLength(150)]
        public string PlanName { get; set; } = string.Empty;

        [MaxLength(50)]
        public string BillingFrequency { get; set; } = "Monthly";

        [Column(TypeName = "decimal(18,2)")]
        public decimal BaseAmount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal GstAmount { get; set; }

        [Column(TypeName = "decimal(18,2)")]
        public decimal AmountPaid { get; set; }

        [MaxLength(40)]
        public string PaymentMethod { get; set; } = "Card";

        [MaxLength(150)]
        public string? MaskedPaymentMethod { get; set; }

        [MaxLength(40)]
        public string PaymentStatus { get; set; } = "Payment Pending"; // Payment Successful | Payment Failed | Payment Pending

        [MaxLength(40)]
        public string MandateStatus { get; set; } = "Not Requested"; // Active | Not Requested | Cancelled | Failed

        [MaxLength(150)]
        public string? GatewayPaymentId { get; set; }

        [MaxLength(300)]
        public string? Remarks { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}