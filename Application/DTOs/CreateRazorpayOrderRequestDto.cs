using System;
using System.Collections.Generic;
using System.Text;

namespace Application.DTOs
{
    public class CreateRazorpayOrderRequestDto
    {
        public string? OrderReferenceId { get; set; }
        public Guid? PlanId { get; set; }
        public string? PlanName { get; set; }
        public decimal? Amount { get; set; }
        public string? UserEmail { get; set; }
    }

    public class VerifyRazorpayPaymentRequestDto
    {
        public string? OrderReferenceId { get; set; }
        public Guid? PlanId { get; set; }
        public string? PlanName { get; set; }
        public decimal? Amount { get; set; }
        public string? UserEmail { get; set; }
        public bool? AutoDebitEnabled { get; set; }
        public string? PaymentMethod { get; set; }
        public string RazorpayOrderId { get; set; } = string.Empty;
        public string RazorpayPaymentId { get; set; } = string.Empty;
        public string RazorpaySignature { get; set; } = string.Empty;
        public List<Guid>? SelectedBookIds { get; set; }
    }
}
