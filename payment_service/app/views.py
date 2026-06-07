import logging
import secrets
import datetime
import jwt
import requests
from rest_framework import viewsets, status, permissions, exceptions
from rest_framework.response import Response
from rest_framework.decorators import action
from django.conf import settings
from django.utils import timezone
from app.models import Payment, PaymentStatus, PaymentMethod
from app.serializers import PaymentSerializer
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
        'username': 'system_payment',
        'email': 'system_payment@ecommerce.internal',
        'role': 'ADMIN',
        'exp': int(expiration.timestamp()),
        'iat': int(timezone.now().timestamp())
    }
    return jwt.encode(payload, settings.JWT_SETTINGS['SECRET_KEY'], algorithm='HS256')

def notify_order_paid(order_id: int) -> bool:
    """
    Call order-service to update the order status to PAID.
    """
    token = generate_system_admin_jwt()
    headers = {
        'Authorization': f'Bearer {token}'
    }
    url = f"{settings.ORDER_SERVICE_URL}{order_id}/"
    payload = {
        'status': 'PAID'
    }
    
    try:
        response = requests.patch(url, json=payload, headers=headers, timeout=2.0)
        if response.status_code == 200:
            logger.info(f"Successfully notified order-service that order {order_id} is PAID.")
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

class PaymentViewSet(viewsets.ModelViewSet):
    serializer_class = PaymentSerializer
    pagination_class = OptionalPageNumberPagination

    def get_permissions(self):
        if self.action == 'create':
            permission_classes = [permissions.IsAuthenticated]
        else:
            permission_classes = [IsAdminUser]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        queryset = Payment.objects.all().order_by('-created_at')
        
        # Search by transaction_id
        search_query = self.request.query_params.get('search')
        if search_query:
            queryset = queryset.filter(transaction_id__icontains=search_query)
            
        # Filter by order_id
        order_id = self.request.query_params.get('order_id')
        if order_id:
            queryset = queryset.filter(order_id=order_id)
            
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
            
        return queryset

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        order_id = serializer.validated_data['order_id']
        amount = serializer.validated_data['amount']
        payment_method = serializer.validated_data.get('payment_method', PaymentMethod.CARD)
        
        # Simulate processing the payment transaction
        # Generate a unique transaction ID
        transaction_id = f"TXN-{secrets.token_hex(8).upper()}"
        payment_status = PaymentStatus.COMPLETED
        
        payment = Payment.objects.create(
            order_id=order_id,
            amount=amount,
            payment_method=payment_method,
            transaction_id=transaction_id,
            status=payment_status
        )
        
        # Notify order-service of completion
        notify_order_paid(order_id)
        
        response_serializer = self.get_serializer(payment)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='order/(?P<order_id>[^/.]+)')
    def get_by_order_id(self, request, order_id=None):
        """
        Custom endpoint: GET /api/payments/order/{order_id}/
        Retrieves all payment transactions matching order_id.
        """
        payments = Payment.objects.filter(order_id=order_id).order_by('-created_at')
        serializer = self.get_serializer(payments, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
