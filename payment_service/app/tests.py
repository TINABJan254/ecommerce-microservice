import jwt
from unittest.mock import patch
from django.urls import reverse
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Payment, PaymentStatus, PaymentMethod

class PaymentServiceTests(APITestCase):
    def setUp(self):
        self.payment_list_url = reverse('payment-list')
        
        self.user_id = 45
        self.customer_headers = self.get_auth_headers(self.user_id, 'buyer', 'CUSTOMER')
        self.admin_headers = self.get_auth_headers(999, 'admin', 'ADMIN')

        # Create some payments in db
        self.payment1 = Payment.objects.create(
            order_id=200,
            payment_method=PaymentMethod.CARD,
            transaction_id='TXN-1111111111111111',
            amount=150.00,
            status=PaymentStatus.COMPLETED
        )
        self.payment2 = Payment.objects.create(
            order_id=300,
            payment_method=PaymentMethod.PAYPAL,
            transaction_id='TXN-2222222222222222',
            amount=45.00,
            status=PaymentStatus.PENDING
        )

        self.payment1_detail_url = reverse('payment-detail', args=[self.payment1.id])
        self.get_by_order_url = reverse('payment-get-by-order-id', args=[200])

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

    # --- Create Payment Tests ---
    @patch('app.views.requests.patch')
    def test_create_payment_success(self, mock_patch):
        class MockPatchResponse:
            status_code = 200
        mock_patch.return_value = MockPatchResponse()

        data = {
            'order_id': 500,
            'amount': '99.50',
            'payment_method': PaymentMethod.PAYPAL
        }
        response = self.client.post(self.payment_list_url, data, **self.customer_headers)
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['order_id'], 500)
        self.assertEqual(float(response.data['amount']), 99.50)
        self.assertEqual(response.data['status'], PaymentStatus.COMPLETED)
        self.assertTrue(response.data['transaction_id'].startswith('TXN-'))

        new_payment = Payment.objects.get(id=response.data['id'])
        self.assertEqual(new_payment.order_id, 500)
        self.assertEqual(new_payment.status, PaymentStatus.COMPLETED)
        
        self.assertTrue(mock_patch.called)
        call_args = mock_patch.call_args
        headers = call_args[1]['headers']
        self.assertIn('Authorization', headers)
        self.assertTrue(headers['Authorization'].startswith('Bearer '))

    # --- Admin Query and Filter Tests ---
    def test_customer_cannot_list_payments(self):
        response = self.client.get(self.payment_list_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_list_payments(self):
        response = self.client.get(self.payment_list_url, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_admin_search_by_transaction_id(self):
        response = self.client.get(f"{self.payment_list_url}?search=1111", **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['transaction_id'], 'TXN-1111111111111111')

    def test_admin_filter_by_order_id(self):
        response = self.client.get(f"{self.payment_list_url}?order_id=300", **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['order_id'], 300)

    # --- Detail Retrieval Tests ---
    def test_customer_cannot_retrieve_detail(self):
        response = self.client.get(self.payment1_detail_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_retrieve_detail(self):
        response = self.client.get(self.payment1_detail_url, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['transaction_id'], self.payment1.transaction_id)

    # --- Get by Order ID Route Tests ---
    def test_customer_cannot_get_by_order_id(self):
        response = self.client.get(self.get_by_order_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_get_by_order_id(self):
        response = self.client.get(self.get_by_order_url, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['order_id'], 200)
