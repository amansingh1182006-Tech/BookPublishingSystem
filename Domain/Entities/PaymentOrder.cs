using System;
using System.ComponentModel.DataAnnotations;

namespace Domain.Entities
{
    public class PaymentOrder
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string UserId { get; set; } = string.Empty;
        public string OrderType { get; set; } = "SingleBook"; 
        public string ReferenceId { get; set; } = string.Empty; 
        public int AccessDays { get; set; } = 365;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "INR";
        public string GatewayOrderId { get; set; } = string.Empty;
        public string? GatewayPaymentId { get; set; }
        public string? GatewaySignature { get; set; }
        public string Status { get; set; } = "Pending"; 
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? PaidAt { get; set; }
    }

    public class ProcessedWebhookEvent
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string EventId { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty;
        public DateTime ProcessedAt { get; set; } = DateTime.UtcNow;
    }
}