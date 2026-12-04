using System;

namespace BookPublishingSystem.Domain.Constants
{
    public static class StaticPlanDefaults
    {
        public static readonly Guid FreeStarterPlanId = new("11111111-1111-1111-1111-111111111101");
        public const string FreePlanCode = "FREE-STARTER";
        public const string FreePlanName = "Free Starter Plan";
        public const decimal FreePlanPrice = 0m;
        public const int FreePlanValidityDays = 365;
        public const bool AutoAssignOnAuth = true;
    }
}