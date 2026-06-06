import jwt
import time
from unittest.mock import patch
from django.urls import reverse
from django.conf import settings
from django.core.cache import cache
from rest_framework import status
from rest_framework.test import APITestCase

class GatewayTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.secret_key = settings.JWT_SETTINGS['SECRET_KEY']

    def get_auth_headers(self, user_id, username, role, expired=False):
        payload = {
            'user_id': user_id,
            'username': username,
            'email': f'{username}@example.com',
            'role': role,
            'exp': time.time() - 3600 if expired else time.time() + 3600
        }
        token = jwt.encode(payload, self.secret_key, algorithm='HS256')
        return {
            'HTTP_AUTHORIZATION': f'Bearer {token}'
        }

    # --- Public Routes Tests ---
    @patch('app.views.requests.request')
    def test_public_login_route_success(self, mock_request):
        class MockResponse:
            content = b'{"token": "dummy_token"}'
            status_code = 200
            headers = {'Content-Type': 'application/json'}
        mock_request.return_value = MockResponse()

        response = self.client.post('/api/users/login/', data={'username': 'test', 'password': 'pwd'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {'token': 'dummy_token'})
        
        # Verify routing destination
        self.assertTrue(mock_request.called)
        call_args = mock_request.call_args
        self.assertEqual(call_args[1]['url'], f"{settings.USER_SERVICE_URL}api/users/login/")

    @patch('app.views.requests.request')
    def test_public_products_get_route_success(self, mock_request):
        class MockResponse:
            content = b'[]'
            status_code = 200
            headers = {'Content-Type': 'application/json'}
        mock_request.return_value = MockResponse()

        response = self.client.get('/api/products/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Verify routing destination
        self.assertTrue(mock_request.called)
        call_args = mock_request.call_args
        self.assertEqual(call_args[1]['url'], f"{settings.PRODUCT_SERVICE_URL}api/products/")

    # --- JWT Validation Tests on Protected Routes ---
    def test_protected_route_requires_auth(self):
        response = self.client.get('/api/users/me/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.json()['error'], 'Authentication credentials were not provided.')

    def test_protected_route_invalid_token(self):
        headers = {'HTTP_AUTHORIZATION': 'Bearer invalid_token_here'}
        response = self.client.get('/api/users/me/', **headers)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.json()['error'], 'Invalid access token.')

    def test_protected_route_expired_token(self):
        headers = self.get_auth_headers(1, 'shopper', 'CUSTOMER', expired=True)
        response = self.client.get('/api/users/me/', **headers)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.json()['error'], 'Access token has expired.')

    @patch('app.views.requests.request')
    def test_protected_route_valid_token_success(self, mock_request):
        class MockResponse:
            content = b'{"id": 1, "username": "shopper"}'
            status_code = 200
            headers = {'Content-Type': 'application/json'}
        mock_request.return_value = MockResponse()

        headers = self.get_auth_headers(1, 'shopper', 'CUSTOMER')
        response = self.client.get('/api/users/me/', **headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json(), {'id': 1, 'username': 'shopper'})
        
        # Verify user info headers were injected
        self.assertTrue(mock_request.called)
        call_args = mock_request.call_args
        forwarded_headers = call_args[1]['headers']
        self.assertEqual(forwarded_headers['X-User-Id'], '1')
        self.assertEqual(forwarded_headers['X-User-Role'], 'CUSTOMER')
        self.assertEqual(forwarded_headers['X-User-Username'], 'shopper')

    # --- Role-Based Authorization Tests ---
    def test_customer_cannot_modify_products(self):
        headers = self.get_auth_headers(1, 'shopper', 'CUSTOMER')
        response = self.client.post('/api/products/', data={'name': 'new'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.json()['error'], 'You do not have permission to perform this action.')

    @patch('app.views.requests.request')
    def test_staff_can_modify_products(self, mock_request):
        class MockResponse:
            content = b'{"id": 99}'
            status_code = 201
            headers = {'Content-Type': 'application/json'}
        mock_request.return_value = MockResponse()

        headers = self.get_auth_headers(2, 'staff_user', 'STAFF')
        response = self.client.post('/api/products/', data={'name': 'new'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_staff_cannot_create_payments(self):
        headers = self.get_auth_headers(2, 'staff_user', 'STAFF')
        response = self.client.post('/api/payments/', data={'order_id': 1}, **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @patch('app.views.requests.request')
    def test_customer_can_create_payments(self, mock_request):
        class MockResponse:
            content = b'{"id": 123}'
            status_code = 201
            headers = {'Content-Type': 'application/json'}
        mock_request.return_value = MockResponse()

        headers = self.get_auth_headers(1, 'shopper', 'CUSTOMER')
        response = self.client.post('/api/payments/', data={'order_id': 1}, **headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_customer_cannot_list_payments(self):
        headers = self.get_auth_headers(1, 'shopper', 'CUSTOMER')
        response = self.client.get('/api/payments/', **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    @patch('app.views.requests.request')
    def test_admin_can_do_anything(self, mock_request):
        class MockResponse:
            content = b'{}'
            status_code = 200
            headers = {'Content-Type': 'application/json'}
        mock_request.return_value = MockResponse()

        headers = self.get_auth_headers(3, 'admin_user', 'ADMIN')
        response = self.client.patch('/api/orders/5/', data={'status': 'PAID'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # --- Downstream Service Outage Tests ---
    @patch('app.views.requests.request')
    def test_downstream_service_outage(self, mock_request):
        import requests
        mock_request.side_effect = requests.RequestException("Connection refused")

        response = self.client.post('/api/users/login/', data={'username': 'test', 'password': 'pwd'})
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(response.json()['error'], 'Service temporarily unavailable.')

    # --- Rate Limiting Tests ---
    @patch('app.views.requests.request')
    def test_rate_limiting_enforced(self, mock_request):
        class MockResponse:
            content = b'{}'
            status_code = 200
            headers = {}
        mock_request.return_value = MockResponse()

        # We perform 100 requests
        for i in range(100):
            response = self.client.post('/api/users/login/', data={'username': 'test'})
            self.assertNotEqual(response.status_code, status.HTTP_429_TOO_MANY_REQUESTS)

        # 101st request should be rate limited
        response_limit = self.client.post('/api/users/login/', data={'username': 'test'})
        self.assertEqual(response_limit.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(response_limit.json()['error'], 'Too many requests. Please try again later.')
