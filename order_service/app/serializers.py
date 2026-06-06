from rest_framework import serializers
from app.models import Order, OrderItem

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'product_id', 'price', 'quantity']

class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'user_id', 'total_amount', 'status',
            'shipping_address', 'note', 'items', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user_id', 'total_amount', 'created_at', 'updated_at']
