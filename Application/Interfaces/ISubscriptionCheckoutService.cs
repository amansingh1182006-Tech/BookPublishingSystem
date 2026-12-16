using Application.DTOs;
using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Application.Interfaces
{
    public interface ISubscriptionCheckoutService
    {
        Task<(int StatusCode, object Body)> CreateRazorpayOrderAsync(ClaimsPrincipal userPrincipal, string? orderReferenceId, Guid? planId, string? planName, decimal? amount, string? userEmail);
        Task<(int StatusCode, object Body)> VerifyRazorpayPaymentAsync(ClaimsPrincipal userPrincipal, string? orderReferenceId, Guid? planId, string? planName, decimal? amount, string? userEmail, bool? autoDebitEnabled, string? paymentMethod, string razorpayOrderId, string razorpayPaymentId, string razorpaySignature, List<Guid>? selectedBookIds);
        Task<(int StatusCode, object Body)> HandleRazorpayWebhookAsync(string rawBody, string? receivedSignature);
        Task<(int StatusCode, object Body)> GetCheckoutContextAsync(ClaimsPrincipal userPrincipal, Guid? planId, string? billingCycle);
        Task<(int StatusCode, object Body)> PrepareOrderReviewAsync(ClaimsPrincipal userPrincipal, PrepareOrderReviewDto? dto);
        Task<(int StatusCode, object Body)> ConfirmPaymentAsync(ClaimsPrincipal userPrincipal, ConfirmSubscriptionPaymentDto? dto);
        Task<(int StatusCode, object Body)> GetSubscriptionManagementAsync(ClaimsPrincipal userPrincipal);
        Task<(int StatusCode, object Body)> UpdateAutoRenewalAsync(ClaimsPrincipal userPrincipal, ToggleAutoRenewalDto? dto);
        Task<(int StatusCode, object Body)> ChangePlanAsync(ClaimsPrincipal userPrincipal, ChangeSubscriptionPlanDto? dto);
    }
}