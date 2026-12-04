using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BookPublishingSystem.Domain.Entities
{
    [Table("PlanBooks")]
    public class PlanBook
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        [Required]
        public Guid PlanId { get; set; }

        [Required]
        public Guid BookId { get; set; }

        public bool IsRoyaltyBook { get; set; }
    }
}