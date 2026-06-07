from django.db import models

class ShipmentStatus(models.TextChoices):
    PREPARING = 'PREPARING', 'Preparing'
    SHIPPING = 'SHIPPING', 'Shipping'
    DELIVERED = 'DELIVERED', 'Delivered'
    FAILED = 'FAILED', 'Failed'

class Shipment(models.Model):
    order_id = models.IntegerField(unique=True)
    status = models.CharField(
        max_length=20,
        choices=ShipmentStatus.choices,
        default=ShipmentStatus.PREPARING
    )
    carrier = models.CharField(max_length=100)
    shipping_method = models.CharField(max_length=100)
    estimate_delivery = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Shipment {self.id} for Order ID {self.order_id} (Status: {self.status})"
