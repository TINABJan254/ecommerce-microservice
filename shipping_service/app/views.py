import logging
import datetime
import jwt
import requests
from rest_framework import viewsets, status, permissions, exceptions
from rest_framework.response import Response
from rest_framework.decorators import action
from django.conf import settings
from django.utils import timezone
from app.models import Shipment, ShipmentStatus
from app.serializers import ShipmentSerializer
from app.permissions import IsAdminUser
from app.pagination import OptionalPageNumberPagination

logger = logging.getLogger(__name__)

def generate_system_admin_jwt() -> str:
    """
    Generate a temporary system-level admin JWT token
    to authorize inter-service status updates.
    """
    expiration = timezone.now() + datetime.timedelta(minutes=5)
    payload = {
        'user_id': 0,
        'username': 'system_shipping',
        'email': 'system_shipping@ecommerce.internal',
        'role': 'ADMIN',
        'exp': int(expiration.timestamp()),
        'iat': int(timezone.now().timestamp())
    }
    return jwt.encode(payload, settings.JWT_SETTINGS['SECRET_KEY'], algorithm='HS256')

def notify_order_status(order_id: int, order_status: str) -> bool:
    """
    Call order-service to update the order status.
    """
    token = generate_system_admin_jwt()
    headers = {
        'Authorization': f'Bearer {token}'
    }
    url = f"{settings.ORDER_SERVICE_URL}{order_id}/"
    payload = {
        'status': order_status
    }
    
    try:
        response = requests.patch(url, json=payload, headers=headers, timeout=2.0)
        if response.status_code == 200:
            logger.info(f"Successfully notified order-service that order {order_id} is {order_status}.")
            return True
        else:
            logger.warning(
                f"Failed to update order {order_id} status in order-service. "
                f"Status code: {response.status_code}, Response: {response.text}"
            )
            return False
    except requests.exceptions.RequestException as e:
        logger.warning(f"Could not connect to order-service to update order {order_id}: {str(e)}")
        return False

def verify_order_ownership(order_id: int, auth_header: str) -> bool:
    """
    Call order-service to verify if the order belongs to the customer.
    The customer Bearer token is forwarded.
    """
    headers = {'Authorization': auth_header} if auth_header else {}
    url = f"{settings.ORDER_SERVICE_URL}{order_id}/"
    
    try:
        response = requests.get(url, headers=headers, timeout=2.0)
        return response.status_code == 200
    except requests.exceptions.RequestException as e:
        logger.warning(f"Could not connect to order-service to verify order {order_id}: {str(e)}")
        return False

class ShipmentViewSet(viewsets.ModelViewSet):
    queryset = Shipment.objects.all().order_by('-created_at')
    serializer_class = ShipmentSerializer
    pagination_class = OptionalPageNumberPagination

    def get_permissions(self):
        if self.action == 'get_by_order_id':
            permission_classes = [permissions.IsAuthenticated]
        else:
            permission_classes = [IsAdminUser]
        return [permission() for permission in permission_classes]

    def perform_create(self, serializer):
        shipment = serializer.save()
        if shipment.status == ShipmentStatus.DELIVERED:
            notify_order_status(shipment.order_id, 'COMPLETED')

    def perform_update(self, serializer):
        shipment = serializer.save()
        if shipment.status == ShipmentStatus.DELIVERED:
            notify_order_status(shipment.order_id, 'COMPLETED')

    @action(detail=False, methods=['get'], url_path='order/(?P<order_id>[^/.]+)')
    def get_by_order_id(self, request, order_id=None):
        """
        Custom endpoint: GET /api/shipments/order/{order_id}/
        Allows Customers to track their shipment after verifying order ownership,
        or Admins to track any shipment.
        """
        user_role = getattr(request.user, 'role', None)
        if user_role != 'ADMIN':
            auth_header = request.headers.get('Authorization')
            if not verify_order_ownership(order_id, auth_header):
                raise exceptions.NotFound("Order not found or access denied")
                
        try:
            shipment = Shipment.objects.get(order_id=order_id)
            serializer = self.get_serializer(shipment)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Shipment.DoesNotExist:
            raise exceptions.NotFound("Shipment details not found for this order")
