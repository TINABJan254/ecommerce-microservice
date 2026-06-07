import jwt
from unittest.mock import patch
from django.urls import reverse
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Shipment, ShipmentStatus

class ShippingServiceTests(APITestCase):
    def setUp(self):
        self.shipment_list_url = reverse('shipment-list')
        
        self.user_id = 77
        self.customer_headers = self.get_auth_headers(self.user_id, 'shopper', 'CUSTOMER')
        self.admin_headers = self.get_auth_headers(999, 'admin', 'ADMIN')

        # Create a shipment in db
        self.shipment1 = Shipment.objects.create(
            order_id=310,
            status=ShipmentStatus.PREPARING,
            carrier='FedEx',
            shipping_method='Standard'
        )

        self.shipment1_detail_url = reverse('shipment-detail', args=[self.shipment1.id])
        self.get_by_order_url = reverse('shipment-get-by-order-id', args=[310])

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

    # --- CRUD Tests (Admin) ---
    def test_admin_create_shipment_success(self):
        data = {
            'order_id': 550,
            'carrier': 'DHL',
            'shipping_method': 'Express',
            'status': ShipmentStatus.PREPARING
        }
        response = self.client.post(self.shipment_list_url, data, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['order_id'], 550)
        self.assertEqual(response.data['status'], ShipmentStatus.PREPARING)

    def test_customer_cannot_create_shipment(self):
        data = {'order_id': 550, 'carrier': 'DHL', 'shipping_method': 'Express'}
        response = self.client.post(self.shipment_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @patch('app.views.requests.patch')
    def test_admin_update_status_to_delivered_triggers_order_completed_sync(self, mock_patch):
        class MockPatchResponse:
            status_code = 200
        mock_patch.return_value = MockPatchResponse()

        response = self.client.patch(
            self.shipment1_detail_url,
            {'status': ShipmentStatus.DELIVERED},
            **self.admin_headers
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], ShipmentStatus.DELIVERED)
        
        self.assertTrue(mock_patch.called)
        call_args = mock_patch.call_args
        headers = call_args[1]['headers']
        self.assertIn('Authorization', headers)
        self.assertTrue(headers['Authorization'].startswith('Bearer '))

    # --- Customer Tracking Tests ---
    @patch('app.views.requests.get')
    def test_customer_retrieve_tracking_success(self, mock_get):
        class MockGetResponse:
            status_code = 200
        mock_get.return_value = MockGetResponse()

        response = self.client.get(self.get_by_order_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['order_id'], 310)
        self.assertEqual(response.data['carrier'], 'FedEx')
        
        self.assertTrue(mock_get.called)
        call_args = mock_get.call_args
        headers = call_args[1]['headers']
        self.assertIn('Authorization', headers)
        self.assertEqual(headers['Authorization'], self.customer_headers['HTTP_AUTHORIZATION'])

    @patch('app.views.requests.get')
    def test_customer_retrieve_tracking_denied(self, mock_get):
        class MockGetResponse:
            status_code = 404
        mock_get.return_value = MockGetResponse()

        response = self.client.get(self.get_by_order_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_retrieve_tracking_without_lookup(self):
        with patch('app.views.requests.get') as mock_get:
            response = self.client.get(self.get_by_order_url, **self.admin_headers)
            self.assertEqual(response.status_code, status.HTTP_200_OK)
            self.assertEqual(response.data['order_id'], 310)
            self.assertFalse(mock_get.called)
