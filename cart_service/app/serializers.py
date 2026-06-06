from rest_framework import serializers
from app.models import Cart, CartItem

class CartItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = CartItem
        fields = ['id', 'product_id', 'quantity', 'price']
        read_only_fields = ['id', 'price']

class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_amount = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ['id', 'user_id', 'items', 'total_amount', 'created_at']
        read_only_fields = ['id', 'created_at']

    def get_total_amount(self, obj):
        return sum(item.price * item.quantity for item in obj.items.all())
