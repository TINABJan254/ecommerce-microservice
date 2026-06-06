from rest_framework import serializers
from app.models import Review

class ReviewSerializer(serializers.ModelSerializer):
    rating = serializers.IntegerField()

    class Meta:
        model = Review
        fields = ['id', 'user_id', 'product_id', 'order_id', 'rating', 'content', 'created_at']
        read_only_fields = ['id', 'user_id', 'created_at']

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

    def validate(self, attrs):
        request = self.context.get('request')
        if not request or not request.user:
            raise serializers.ValidationError("Authentication required.")
            
        user_id = request.user.id
        product_id = attrs.get('product_id')
        
        # Unique review check on creation
        if self.instance is None:
            if Review.objects.filter(user_id=user_id, product_id=product_id).exists():
                raise serializers.ValidationError("You have already reviewed this product.")
                
        return attrs
