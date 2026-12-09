using System.ComponentModel.DataAnnotations;

namespace Application.DTOs.Payments
{
    public class CreatePaymentOrderRequest
    {
        [Required]
        public string OrderType { get; set; } = "SingleBook"; 

        [Required]
        public string ReferenceId { get; set; } = string.Empty;

        public int AccessDays { get; set; } = 365;
    }

    public class CreatePaymentOrderResponse
    {
        public Guid OrderId { get; set; }
        public string GatewayOrderId { get; set; } = string.Empty;
        public string KeyId { get; set; } = string.Empty;
        public long AmountInPaise { get; set; }
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "INR";
        public string ItemTitle { get; set; } = string.Empty;
    }

    public class VerifyPaymentRequest
    {
        [Required]
        public string GatewayOrderId { get; set; } = string.Empty;

        [Required]
        public string GatewayPaymentId { get; set; } = string.Empty;

        [Required]
        public string GatewaySignature { get; set; } = string.Empty;
    }
}