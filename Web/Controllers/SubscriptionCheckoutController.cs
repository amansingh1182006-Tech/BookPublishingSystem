using Application.DTOs;
using Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Web.Controllers
{
    [ApiController]
    [Route("api/subscription")]
    [Authorize]
    public class SubscriptionCheckoutController : ControllerBase
    {
        private readonly ISubscriptionCheckoutService _checkoutService;

        public SubscriptionCheckoutController(ISubscriptionCheckoutService checkoutService)
        {
            _checkoutService = checkoutService;
        }

        private IActionResult ToActionResult((int StatusCode, object Body) result)
            => StatusCode(result.StatusCode, result.Body);

        [HttpPost("create-razorpay-order")]
        public async Task<IActionResult> CreateRazorpayOrder([FromBody] CreateRazorpayOrderRequestDto? dto)
            => ToActionResult(await _checkoutService.CreateRazorpayOrderAsync(
                User, dto?.OrderReferenceId, dto?.PlanId, dto?.PlanName, dto?.Amount, dto?.UserEmail));

        [HttpPost("verify-razorpay-payment")]
        public async Task<IActionResult> VerifyRazorpayPayment([FromBody] VerifyRazorpayPaymentRequestDto? dto)
        {
            if (dto == null)
                return BadRequest(new { success = false, message = "Invalid verification request." });

            return ToActionResult(await _checkoutService.VerifyRazorpayPaymentAsync(
                User, dto.OrderReferenceId, dto.PlanId, dto.PlanName, dto.Amount,
                dto.UserEmail, dto.AutoDebitEnabled, dto.PaymentMethod, dto.RazorpayOrderId,
                dto.RazorpayPaymentId, dto.RazorpaySignature, dto.SelectedBookIds));
        }

        [HttpPost("razorpay-webhook")]
        [AllowAnonymous]
        public async Task<IActionResult> RazorpayWebhook()
        {
            string receivedSignature = Request.Headers["X-Razorpay-Signature"].FirstOrDefault() ?? string.Empty;

            Request.EnableBuffering();
            string rawBody;
            using (var reader = new StreamReader(Request.Body, Encoding.UTF8, detectEncodingFromByteOrderMarks: false, leaveOpen: true))
            {
                rawBody = await reader.ReadToEndAsync();
                Request.Body.Position = 0;
            }

            return ToActionResult(await _checkoutService.HandleRazorpayWebhookAsync(rawBody, receivedSignature));
        }

        [HttpGet("checkout-context")]
        public async Task<IActionResult> GetCheckoutContext([FromQuery] Guid? planId = null, [FromQuery] string? billingCycle = null)
            => ToActionResult(await _checkoutService.GetCheckoutContextAsync(User, planId, billingCycle));

        [HttpPost("review-order")]
        public async Task<IActionResult> PrepareOrderReview([FromBody] PrepareOrderReviewDto? dto)
            => ToActionResult(await _checkoutService.PrepareOrderReviewAsync(User, dto));

        [HttpPost("confirm-payment")]
        public async Task<IActionResult> ConfirmPayment([FromBody] ConfirmSubscriptionPaymentDto? dto)
            => ToActionResult(await _checkoutService.ConfirmPaymentAsync(User, dto));

        [HttpGet("manage")]
        public async Task<IActionResult> GetSubscriptionManagement()
            => ToActionResult(await _checkoutService.GetSubscriptionManagementAsync(User));

        [HttpPost("auto-renewal")]
        public async Task<IActionResult> UpdateAutoRenewal([FromBody] ToggleAutoRenewalDto? dto)
            => ToActionResult(await _checkoutService.UpdateAutoRenewalAsync(User, dto));

        [HttpPost("change-plan")]
        public async Task<IActionResult> ChangePlan([FromBody] ChangeSubscriptionPlanDto? dto)
            => ToActionResult(await _checkoutService.ChangePlanAsync(User, dto));

       
    }
}