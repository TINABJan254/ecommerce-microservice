from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator

class Review(models.Model):
    user_id = models.IntegerField()
    product_id = models.IntegerField()
    order_id = models.IntegerField()
    rating = models.IntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5)
        ]
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user_id', 'product_id')
        ordering = ['-created_at']

    def __str__(self):
        return f"Review {self.id} for Product {self.product_id} by User {self.user_id} (Rating: {self.rating})"
