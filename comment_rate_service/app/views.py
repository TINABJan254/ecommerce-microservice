import logging
import requests
from django.conf import settings
from rest_framework import viewsets, mixins, status, exceptions
from rest_framework.response import Response
from app.models import Review
from app.serializers import ReviewSerializer
from app.permissions import ReviewPermission
from app.pagination import OptionalPageNumberPagination

logger = logging.getLogger(__name__)

class ReviewViewSet(mixins.CreateModelMixin,
                    mixins.ListModelMixin,
                    mixins.RetrieveModelMixin,
                    mixins.DestroyModelMixin,
                    viewsets.GenericViewSet):
    serializer_class = ReviewSerializer
    permission_classes = [ReviewPermission]
    pagination_class = OptionalPageNumberPagination

    def get_queryset(self):
        queryset = Review.objects.all()
        product_id = self.request.query_params.get('product_id')
        if product_id is not None:
            queryset = queryset.filter(product_id=product_id)
        return queryset

    def perform_create(self, serializer):
        product_id = serializer.validated_data.get('product_id')
        order_id = serializer.validated_data.get('order_id')
        
        # Verify purchase via order-service
        auth_header = self.request.headers.get('Authorization')
        headers = {'Authorization': auth_header} if auth_header else {}
        
        order_url = f"{settings.ORDER_SERVICE_URL}{order_id}/"
        
        try:
            response = requests.get(order_url, headers=headers, timeout=2.0)
        except requests.RequestException as e:
            logger.error(f"Failed to connect to order-service: {str(e)}")
            raise exceptions.APIException(
                detail="Could not connect to order-service to verify purchase.",
                code=status.HTTP_503_SERVICE_UNAVAILABLE
            )
            
        if response.status_code != 200:
            raise exceptions.ValidationError("Invalid order. Order not found or inaccessible.")
            
        try:
            order_data = response.json()
        except ValueError:
            raise exceptions.APIException("Invalid response format from order-service.")
            
        # Verify order ownership
        if order_data.get('user_id') != self.request.user.id:
            raise exceptions.ValidationError("This order does not belong to you.")
            
        # Verify product is in the order
        items = order_data.get('items', [])
        purchased_product_ids = [item.get('product_id') for item in items]
        
        if product_id not in purchased_product_ids:
            raise exceptions.ValidationError("You did not purchase this product in this order.")
            
        # Save review with the authenticated user's ID
        serializer.save(user_id=self.request.user.id)
