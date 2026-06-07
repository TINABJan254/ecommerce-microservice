import logging
import requests
from django.db import transaction
from django.conf import settings
from rest_framework import viewsets, status, permissions, exceptions
from rest_framework.response import Response
from app.models import Order, OrderItem, OrderStatus
from app.serializers import OrderSerializer
from app.permissions import IsAdminUser
from app.pagination import OptionalPageNumberPagination

logger = logging.getLogger(__name__)

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    pagination_class = OptionalPageNumberPagination

    def get_permissions(self):
        if self.action in ['update', 'partial_update', 'destroy']:
            permission_classes = [IsAdminUser]
        else:
            permission_classes = [permissions.IsAuthenticated]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        user = self.request.user
        if getattr(user, 'role', None) == 'ADMIN':
            return Order.objects.all().order_by('-created_at')
        return Order.objects.filter(user_id=user.id).order_by('-created_at')

    def create(self, request, *args, **kwargs):
        shipping_address = request.data.get('shipping_address')
        note = request.data.get('note', '')

        if not shipping_address:
            return Response({'error': 'shipping_address is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Forward the client's JWT Authorization token to the cart-service
        auth_header = request.headers.get('Authorization')
        headers = {'Authorization': auth_header} if auth_header else {}

        # Fetch cart details from cart-service
        cart_url = f"{settings.CART_SERVICE_URL}me/"
        try:
            cart_response = requests.get(cart_url, headers=headers, timeout=2.0)
            if cart_response.status_code != 200:
                return Response(
                    {'error': 'Could not retrieve shopping cart from cart-service'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            cart_data = cart_response.json()
        except requests.exceptions.RequestException as e:
            return Response(
                {'error': f'Could not connect to cart-service: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        items = cart_data.get('items', [])
        if not items:
            return Response({'error': 'Cannot place an order with an empty cart'}, status=status.HTTP_400_BAD_REQUEST)

        # Database transactional creation
        try:
            with transaction.atomic():
                order = Order.objects.create(
                    user_id=request.user.id,
                    total_amount=cart_data.get('total_amount', 0.00),
                    status=OrderStatus.PENDING,
                    shipping_address=shipping_address,
                    note=note
                )

                for item in items:
                    OrderItem.objects.create(
                        order=order,
                        product_id=item['product_id'],
                        price=item['price'],
                        quantity=item['quantity']
                    )
        except Exception as e:
            logger.error(f"Failed to create order transaction: {str(e)}")
            return Response({'error': 'Order creation failed'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        # Clear cart gracefully by forwarding the token
        clear_url = f"{settings.CART_SERVICE_URL}me/clear/"
        try:
            clear_response = requests.delete(clear_url, headers=headers, timeout=2.0)
            if clear_response.status_code != 200:
                logger.warning(
                    f"Order {order.id} was created, but failed to clear cart. cart-service returned {clear_response.status_code}"
                )
        except requests.exceptions.RequestException as e:
            logger.warning(f"Order {order.id} was created, but cart-service could not be contacted to clear the cart: {str(e)}")

        serializer = self.get_serializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def retrieve(self, request, *args, **kwargs):
        order = self.get_object()
        # Non-admin users can only retrieve their own orders
        if getattr(request.user, 'role', None) != 'ADMIN' and order.user_id != request.user.id:
            raise exceptions.NotFound()
        serializer = self.get_serializer(order)
        return Response(serializer.data)

    def partial_update(self, request, *args, **kwargs):
        order = self.get_object()
        status_value = request.data.get('status')
        
        if status_value is not None:
            if status_value not in OrderStatus.values:
                return Response(
                    {'error': f"Invalid status. Must be one of {OrderStatus.values}"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            order.status = status_value
            order.save()
            
        serializer = self.get_serializer(order)
        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)
