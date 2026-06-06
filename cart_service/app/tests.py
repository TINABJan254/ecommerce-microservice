import jwt
from unittest.mock import patch
from django.urls import reverse
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Cart, CartItem

class CartServiceTests(APITestCase):
    def setUp(self):
        self.cart_create_url = reverse('cart-create')
        self.cart_me_url = reverse('cart-me')
        self.cart_item_add_url = reverse('cart-item-add')
        self.cart_clear_url = reverse('cart-clear')
        
        self.user_id = 99
        self.auth_headers = self.get_auth_headers(self.user_id, 'shopper', 'CUSTOMER')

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

    def test_internal_create_cart(self):
        response = self.client.post(self.cart_create_url, {'user_id': 150})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['user_id'], 150)
        self.assertEqual(Cart.objects.filter(user_id=150).count(), 1)

    def test_get_cart_me_unauthenticated(self):
        response = self.client.get(self.cart_me_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_get_cart_me_authenticated_creates_automatically(self):
        response = self.client.get(self.cart_me_url, **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['user_id'], self.user_id)
        self.assertEqual(len(response.data['items']), 0)
        self.assertEqual(float(response.data['total_amount']), 0.00)

    @patch('app.views.requests.get')
    def test_add_item_to_cart_success(self, mock_get):
        class MockResponse:
            status_code = 200
            def json(self):
                return {'id': 5, 'name': 'Book', 'price': '15.50', 'slug': 'book'}
        mock_get.return_value = MockResponse()

        response = self.client.post(
            self.cart_item_add_url,
            {'product_id': 5, 'quantity': 2},
            **self.auth_headers
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['items']), 1)
        self.assertEqual(response.data['items'][0]['product_id'], 5)
        self.assertEqual(response.data['items'][0]['quantity'], 2)
        self.assertEqual(float(response.data['items'][0]['price']), 15.50)
        self.assertEqual(float(response.data['total_amount']), 31.00)

    @patch('app.views.requests.get')
    def test_add_item_to_cart_not_found(self, mock_get):
        class MockResponse:
            status_code = 404
        mock_get.return_value = MockResponse()

        response = self.client.post(
            self.cart_item_add_url,
            {'product_id': 999, 'quantity': 1},
            **self.auth_headers
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch('app.views.requests.get')
    def test_add_same_item_twice_increments_quantity(self, mock_get):
        class MockResponse:
            status_code = 200
            def json(self):
                return {'id': 12, 'name': 'Widget', 'price': '10.00', 'slug': 'widget'}
        mock_get.return_value = MockResponse()

        # Add once
        self.client.post(self.cart_item_add_url, {'product_id': 12, 'quantity': 1}, **self.auth_headers)
        # Add twice
        response = self.client.post(self.cart_item_add_url, {'product_id': 12, 'quantity': 3}, **self.auth_headers)
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['items']), 1)
        self.assertEqual(response.data['items'][0]['quantity'], 4)
        self.assertEqual(float(response.data['total_amount']), 40.00)

    @patch('app.views.requests.get')
    def test_update_item_quantity(self, mock_get):
        class MockResponse:
            status_code = 200
            def json(self):
                return {'id': 7, 'name': 'Item', 'price': '5.00', 'slug': 'item'}
        mock_get.return_value = MockResponse()

        add_res = self.client.post(self.cart_item_add_url, {'product_id': 7, 'quantity': 1}, **self.auth_headers)
        item_id = add_res.data['items'][0]['id']
        
        item_detail_url = reverse('cart-item-detail', args=[item_id])
        response = self.client.patch(item_detail_url, {'quantity': 5}, **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['items'][0]['quantity'], 5)
        self.assertEqual(float(response.data['total_amount']), 25.00)

    @patch('app.views.requests.get')
    def test_delete_item(self, mock_get):
        class MockResponse:
            status_code = 200
            def json(self):
                return {'id': 7, 'name': 'Item', 'price': '5.00', 'slug': 'item'}
        mock_get.return_value = MockResponse()

        add_res = self.client.post(self.cart_item_add_url, {'product_id': 7, 'quantity': 1}, **self.auth_headers)
        item_id = add_res.data['items'][0]['id']
        
        item_detail_url = reverse('cart-item-detail', args=[item_id])
        response = self.client.delete(item_detail_url, **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['items']), 0)
        self.assertEqual(float(response.data['total_amount']), 0.00)

    @patch('app.views.requests.get')
    def test_clear_cart(self, mock_get):
        class MockResponse:
            status_code = 200
            def json(self):
                return {'id': 1, 'name': 'A', 'price': '2.00', 'slug': 'a'}
        mock_get.return_value = MockResponse()

        self.client.post(self.cart_item_add_url, {'product_id': 1, 'quantity': 1}, **self.auth_headers)
        
        response = self.client.delete(self.cart_clear_url, **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['items']), 0)
        self.assertEqual(float(response.data['total_amount']), 0.00)
