using System.Threading;
using System.Threading.Tasks;
using BookPublishingSystem.Domain.Entities;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Application.Interfaces
{
    public interface IApplicationDbContext
    {
        DbSet<Book> Books { get; }
        DbSet<BookSegmentAlpha> BookSegmentsAlpha { get; set; }
        DbSet<BookSegmentBeta> BookSegmentsBeta { get; set; }
        DbSet<BookSegmentGamma> BookSegmentsGamma { get; set; }
        DbSet<Category> Categories { get; set; }
        DbSet<Author> Authors { get; set; }
        DbSet<Language> Languages { get; set; }
        DbSet<Keyword> Keywords { get; set; }
        DbSet<Customer> Customers { get; set; }

        
        DbSet<BookPublishingSystem.Domain.Entities.Plan> Plans { get; set; }
        DbSet<BookPublishingSystem.Domain.Entities.PlanFeature> PlanFeatures { get; set; }

        DbSet<UserSubscription> UserSubscriptions { get; set; }
        DbSet<UserReadingProgress> UserReadingProgress { get; set; }
        DbSet<UserSession> UserSessions { get; set; }

        
        DbSet<Vendor> Vendors { get; set; }
        DbSet<VendorRoyaltyRule> VendorRoyaltyRules { get; set; }

         DbSet<Bundle> Bundles { get; set; }
         DbSet<BundleItem> BundleItems { get; set; }
         DbSet<VendorRoyaltyTransaction> VendorRoyaltyTransactions { get; set; }
         DbSet<Journal> Journals { get; set; }
         DbSet<ContactMessage> ContactMessages { get; set; }
        
         DbSet<SavedPaymentMethod> SavedPaymentMethods { get; set; }
         DbSet<SubscriptionOrderIntent> SubscriptionOrderIntents { get; set; }
        DbSet<SubscriptionPaymentTransaction> SubscriptionPaymentTransactions { get; set; }

        Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
    }
}