using Application.Interfaces;
using BookPublishingSystem.Domain.Constants;
using BookPublishingSystem.Domain.Entities;
using Domain.Entities;
using Infrastructure.Persistence.Configurations;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using System.Reflection.Emit;

namespace Infrastructure.Persistence
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser, ApplicationRole, string>, IApplicationDbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Book> Books => Set<Book>();
        
       
        public DbSet<Category> Categories { get; set; }
        public DbSet<Author> Authors { get; set; }
        public DbSet<Language> Languages { get; set; }
        public DbSet<Keyword> Keywords { get; set; }
        public DbSet<Customer> Customers { get; set; }
        public DbSet<BookSegmentAlpha> BookSegmentsAlpha { get; set; }
        public DbSet<BookSegmentBeta> BookSegmentsBeta { get; set; }
        public DbSet<BookSegmentGamma> BookSegmentsGamma { get; set; }
        public DbSet<Plan> Plans { get; set; }
        public DbSet<PlanFeature> PlanFeatures { get; set; }
        public DbSet<UserSubscription> UserSubscriptions { get; set; }
        public DbSet<UserReadingProgress> UserReadingProgress { get; set; }
        public DbSet<UserSession> UserSessions { get; set; }

        public DbSet<Vendor> Vendors { get; set; }
        public DbSet<VendorRoyaltyRule> VendorRoyaltyRules { get; set; }

        public DbSet<Bundle> Bundles { get; set; }
        public DbSet<BundleItem> BundleItems { get; set; }
        public DbSet<VendorRoyaltyTransaction> VendorRoyaltyTransactions { get; set; }

        public DbSet<Journal> Journals { get; set; }
        public DbSet<ContactMessage> ContactMessages { get; set; }
        public DbSet<PlanBook> PlanBooks { get; set; }
       
        public DbSet<SavedPaymentMethod> SavedPaymentMethods { get; set; }
        public DbSet<SubscriptionOrderIntent> SubscriptionOrderIntents { get; set; }
        public DbSet<SubscriptionPaymentTransaction> SubscriptionPaymentTransactions { get; set; }
        public DbSet<BookContentItem> BookContentItems => Set<BookContentItem>();
        public DbSet<BookRemedyIndex> BookRemedyIndexes { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
           
            base.OnModelCreating(builder);
            builder.Entity<PaymentOrder>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Amount).HasColumnType("decimal(18,2)");
                entity.Property(e => e.Currency).HasMaxLength(10);
                entity.Property(e => e.OrderType).HasMaxLength(32);
                entity.Property(e => e.Status).HasMaxLength(32);
                entity.Property(e => e.GatewayOrderId).HasMaxLength(128);
                entity.Property(e => e.GatewayPaymentId).HasMaxLength(128);

                entity.HasIndex(e => e.GatewayOrderId).IsUnique();
                entity.HasIndex(e => new { e.UserId, e.Status });
            });
            builder.Entity<BookContentItem>(entity =>
            {
                entity.ToTable("BookContentItems", t =>
                    t.HasCheckConstraint("CK_BookContentItems_PageRange", "[StartPage] >= 1 AND [EndPage] >= [StartPage]"));

                entity.HasKey(e => e.Id);

                entity.Property(e => e.ItemType)
                    .IsRequired()
                    .HasMaxLength(32);

                entity.Property(e => e.Title)
                    .IsRequired()
                    .HasMaxLength(250);

                entity.Property(e => e.ParentTitle)
                    .HasMaxLength(250);

                entity.HasIndex(e => new { e.BookId, e.ItemType, e.SortOrder, e.StartPage });
            });

            builder.Entity<ProcessedWebhookEvent>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.Property(e => e.EventId).HasMaxLength(128);
                entity.Property(e => e.EventType).HasMaxLength(64);

                entity.HasIndex(e => e.EventId).IsUnique();
            });

            builder.Entity<ApplicationUser>(entity =>
            {
                entity.ToTable("AspNetUsers");
            });

            builder.Entity<ApplicationRole>(entity =>
            {
                entity.ToTable("AspNetRoles");
            });
            builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserRole<string>>().ToTable("AspNetUserRoles");
            builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserClaim<string>>().ToTable("AspNetUserClaims");
            builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserLogin<string>>().ToTable("AspNetUserLogins");
            builder.Entity<Microsoft.AspNetCore.Identity.IdentityRoleClaim<string>>().ToTable("AspNetRoleClaims");
            builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserToken<string>>().ToTable("AspNetUserTokens");

            builder.Entity<BookSegmentAlpha>().ToTable("BookSegmentAlpha");
            builder.Entity<BookSegmentBeta>().ToTable("BookSegmentBeta");
            builder.Entity<BookSegmentGamma>().ToTable("BookSegmentGamma");

            builder.Entity<PlanFeature>(entity =>
            {
                entity.ToTable("PlanFeatures");
                entity.HasKey(pf => pf.Id);

                entity.HasOne(pf => pf.Plan)
                      .WithMany(p => p.Features)
                      .HasForeignKey(pf => pf.PlanId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            builder.Entity<Customer>(entity =>
            {
                entity.ToTable("Customers");

                entity.HasOne(c => c.User)
                      .WithMany()
                      .HasForeignKey(c => c.UserId)
                      .OnDelete(DeleteBehavior.Restrict); 

                entity.HasOne(c => c.Book)
                      .WithMany()
                      .HasForeignKey(c => c.BookId)
                      .OnDelete(DeleteBehavior.Restrict);
            });
            builder.Entity<PlanBook>(entity =>
            {
                entity.HasKey(e => e.Id);
                entity.HasIndex(e => e.PlanId);
            });

            builder.Entity<UserReadingProgress>(entity =>
            {
                entity.HasKey(e => e.Id);

                entity.HasOne(e => e.Book)
                      .WithMany()
                      .HasForeignKey(e => e.BookId)
                      .OnDelete(DeleteBehavior.NoAction);
            });

            builder.Entity<BundleItem>()
                .HasOne(bi => bi.Bundle)
                .WithMany(b => b.BundleItems)
                .HasForeignKey(bi => bi.BundleId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<BundleItem>()
                .HasOne(bi => bi.Book)
                .WithMany()
                .HasForeignKey(bi => bi.BookId)
                .OnDelete(DeleteBehavior.Restrict);


        }
    }
}
