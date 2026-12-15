using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;

namespace Infrastructure.Persistence.Configurations
{
    public class BookContentItemConfiguration : IEntityTypeConfiguration<BookContentItem>
    {
        public void Configure(EntityTypeBuilder<BookContentItem> builder)
        {
            builder.ToTable("BookContentItems", t =>
                t.HasCheckConstraint("CK_BookContentItems_PageRange", "[StartPage] >= 1 AND [EndPage] >= [StartPage]"));

            builder.HasKey(x => x.Id);

            builder.Property(x => x.ItemType)
                .IsRequired()
                .HasMaxLength(32);

            builder.Property(x => x.Title)
                .IsRequired()
                .HasMaxLength(250);

            builder.Property(x => x.ParentTitle)
                .HasMaxLength(250);

            builder.HasIndex(x => new { x.BookId, x.ItemType, x.SortOrder, x.StartPage });
        }
    }
}
