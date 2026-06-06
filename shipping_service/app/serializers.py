from rest_framework import serializers
from app.models import Shipment

class ShipmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = [
            'id', 'order_id', 'status', 'carrier',
            'shipping_method', 'estimate_delivery', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
