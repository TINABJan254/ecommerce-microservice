from rest_framework import serializers
from app.models import Category, Product

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'created_at']
        read_only_fields = ['id', 'slug', 'created_at']

class ProductSerializer(serializers.ModelSerializer):
    category_details = CategorySerializer(source='category', read_only=True)
    category = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all(), required=False)
    category_id = serializers.PrimaryKeyRelatedField(queryset=Category.objects.all(), source='category', required=False)
    image_url = serializers.CharField(max_length=500, required=False, allow_null=True, allow_blank=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'price', 'sku', 'image_url',
            'description', 'category', 'category_id', 'category_details', 'brand', 'created_at'
        ]
        read_only_fields = ['id', 'slug', 'created_at']

    def validate(self, attrs):
        if 'category' not in attrs:
            raise serializers.ValidationError({"category": "This field is required."})
        return attrs
