import jwt
from unittest.mock import patch
from django.urls import reverse
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Order, OrderItem, OrderStatus

class OrderServiceTests(APITestCase):
    def setUp(self):
        self.order_list_url = reverse('order-list')
        
        self.user_id = 10
        self.other_user_id = 20
        self.customer_headers = self.get_auth_headers(self.user_id, 'customer', 'CUSTOMER')
        self.other_customer_headers = self.get_auth_headers(self.other_user_id, 'other', 'CUSTOMER')
        self.admin_headers = self.get_auth_headers(999, 'admin', 'ADMIN')

        # Create some orders in db
        self.order1 = Order.objects.create(
            user_id=self.user_id,
            total_amount=100.00,
            status=OrderStatus.PENDING,
            shipping_address='Addr 1'
        )
        self.item1 = OrderItem.objects.create(
            order=self.order1,
            product_id=1,
            price=50.00,
            quantity=2
        )

        self.order2 = Order.objects.create(
            user_id=self.other_user_id,
            total_amount=45.00,
            status=OrderStatus.PAID,
            shipping_address='Addr 2'
        )
        self.item2 = OrderItem.objects.create(
            order=self.order2,
            product_id=2,
            price=15.00,
            quantity=3
        )
        
        self.order1_detail_url = reverse('order-detail', args=[self.order1.id])
        self.order2_detail_url = reverse('order-detail', args=[self.order2.id])

    def get_auth_headers(self, user_id, username, role):
        payload = {
            'user_id': user_id,
            'username': username,
            'email': f'{username}@example.com',
            'role': role
        }
        token = jwt.encode(payload, settings.JWT_SETTINGS['SECRET_KEY'], algorithm='HS256')
        return {
            'HTTP_AUTHORIZATION': f'Bearer {token}'
        }

    # --- Create Order Tests ---
    @patch('app.views.requests.delete')
    @patch('app.views.requests.get')
    def test_create_order_success(self, mock_get, mock_delete):
        # Mock GET to cart-service
        class MockGetCartResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 1,
                    'user_id': 10,
                    'total_amount': '75.00',
                    'items': [
                        {'product_id': 10, 'quantity': 3, 'price': '25.00'}
                    ]
                }
        mock_get.return_value = MockGetCartResponse()

        # Mock DELETE to cart-service
        class MockDeleteCartResponse:
            status_code = 200
        mock_delete.return_value = MockDeleteCartResponse()

        data = {
            'shipping_address': 'New Shipping Addr',
            'note': 'Fragile'
        }
        response = self.client.post(self.order_list_url, data, **self.customer_headers)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(float(response.data['total_amount']), 75.00)
        self.assertEqual(response.data['status'], OrderStatus.PENDING)
        self.assertEqual(response.data['shipping_address'], 'New Shipping Addr')
        self.assertEqual(len(response.data['items']), 1)
        self.assertEqual(response.data['items'][0]['product_id'], 10)
        self.assertEqual(response.data['items'][0]['quantity'], 3)

        # Check DB
        new_order = Order.objects.get(id=response.data['id'])
        self.assertEqual(new_order.user_id, self.user_id)
        self.assertEqual(new_order.items.count(), 1)
        
        self.assertTrue(mock_get.called)
        self.assertTrue(mock_delete.called)

    @patch('app.views.requests.get')
    def test_create_order_empty_cart_fails(self, mock_get):
        class MockGetCartResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 1,
                    'user_id': 10,
                    'total_amount': '0.00',
                    'items': []
                }
        mock_get.return_value = MockGetCartResponse()

        data = {'shipping_address': 'Addr'}
        response = self.client.post(self.order_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # --- Listing and Retrieve Tests ---
    def test_customer_list_only_own_orders(self):
        response = self.client.get(self.order_list_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], self.order1.id)

    def test_admin_list_all_orders(self):
        response = self.client.get(self.order_list_url, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_customer_retrieve_own_order_success(self):
        response = self.client.get(self.order1_detail_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['id'], self.order1.id)

    def test_customer_retrieve_other_order_not_found(self):
        response = self.client.get(self.order2_detail_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_retrieve_any_order_success(self):
        response = self.client.get(self.order2_detail_url, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['id'], self.order2.id)

    # --- Status Update Tests ---
    def test_customer_cannot_update_order_status(self):
        response = self.client.patch(
            self.order1_detail_url,
            {'status': OrderStatus.PAID},
            **self.customer_headers
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_update_order_status(self):
        response = self.client.patch(
            self.order1_detail_url,
            {'status': OrderStatus.PAID},
            **self.admin_headers
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], OrderStatus.PAID)
        self.order1.refresh_from_db()
        self.assertEqual(self.order1.status, OrderStatus.PAID)

    def test_admin_invalid_status_fails(self):
        response = self.client.patch(
            self.order1_detail_url,
            {'status': 'INVALID_STATUS'},
            **self.admin_headers
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
