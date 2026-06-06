import jwt
from unittest.mock import patch
from django.urls import reverse
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Review

class ReviewServiceTests(APITestCase):
    def setUp(self):
        self.review_list_url = reverse('review-list')
        
        self.customer_user_id = 100
        self.customer_headers = self.get_auth_headers(self.customer_user_id, 'shopper', 'CUSTOMER')
        self.admin_headers = self.get_auth_headers(999, 'admin', 'ADMIN')
        self.staff_headers = self.get_auth_headers(500, 'staff_member', 'STAFF')
        
        # Create a pre-existing review in database
        self.review1 = Review.objects.create(
            user_id=101,
            product_id=22,
            order_id=45,
            rating=5,
            content="Awesome product!"
        )
        self.review1_detail_url = reverse('review-detail', args=[self.review1.id])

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

    # --- Create Review Tests ---
    
    @patch('app.views.requests.get')
    def test_customer_create_review_success(self, mock_get):
        class MockGetResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 200,
                    'user_id': 100, # Matches customer_user_id
                    'items': [
                        {'product_id': 10, 'price': '99.99', 'quantity': 1}
                    ]
                }
        mock_get.return_value = MockGetResponse()

        data = {
            'product_id': 10,
            'order_id': 200,
            'rating': 4,
            'content': 'Very good quality.'
        }
        
        response = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['user_id'], 100)
        self.assertEqual(response.data['product_id'], 10)
        self.assertEqual(response.data['rating'], 4)
        self.assertEqual(response.data['content'], 'Very good quality.')
        
        # Verify call to order-service
        self.assertTrue(mock_get.called)
        call_args = mock_get.call_args
        self.assertIn('Authorization', call_args[1]['headers'])
        self.assertEqual(
            call_args[1]['headers']['Authorization'],
            self.customer_headers['HTTP_AUTHORIZATION']
        )

    @patch('app.views.requests.get')
    def test_customer_create_review_order_not_found(self, mock_get):
        class MockGetResponse:
            status_code = 404
        mock_get.return_value = MockGetResponse()

        data = {
            'product_id': 10,
            'order_id': 200,
            'rating': 4,
            'content': 'Very good quality.'
        }
        
        response = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Invalid order. Order not found or inaccessible.', str(response.data))

    @patch('app.views.requests.get')
    def test_customer_create_review_not_owned_order(self, mock_get):
        class MockGetResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 200,
                    'user_id': 999, # Mismatch (not 100)
                    'items': [
                        {'product_id': 10, 'price': '99.99', 'quantity': 1}
                    ]
                }
        mock_get.return_value = MockGetResponse()

        data = {
            'product_id': 10,
            'order_id': 200,
            'rating': 4,
            'content': 'Very good quality.'
        }
        
        response = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('This order does not belong to you.', str(response.data))

    @patch('app.views.requests.get')
    def test_customer_create_review_product_not_in_order(self, mock_get):
        class MockGetResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 200,
                    'user_id': 100,
                    'items': [
                        {'product_id': 55, 'price': '99.99', 'quantity': 1} # Doesn't contain 10
                    ]
                }
        mock_get.return_value = MockGetResponse()

        data = {
            'product_id': 10,
            'order_id': 200,
            'rating': 4,
            'content': 'Very good quality.'
        }
        
        response = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('You did not purchase this product in this order.', str(response.data))

    @patch('app.views.requests.get')
    def test_duplicate_review_denied(self, mock_get):
        class MockGetResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 200,
                    'user_id': 100,
                    'items': [
                        {'product_id': 10, 'price': '99.99', 'quantity': 1}
                    ]
                }
        mock_get.return_value = MockGetResponse()

        # Write first review successfully
        data = {
            'product_id': 10,
            'order_id': 200,
            'rating': 4,
            'content': 'First review.'
        }
        response = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        # Try to review the same product again
        response2 = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('You have already reviewed this product.', str(response2.data))

    @patch('app.views.requests.get')
    def test_invalid_rating(self, mock_get):
        class MockGetResponse:
            status_code = 200
            def json(self):
                return {
                    'id': 200,
                    'user_id': 100,
                    'items': [
                        {'product_id': 10, 'price': '99.99', 'quantity': 1}
                    ]
                }
        mock_get.return_value = MockGetResponse()

        # Rating too high
        data = {
            'product_id': 10,
            'order_id': 200,
            'rating': 6,
            'content': 'Amazing!'
        }
        response = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Rating must be between 1 and 5.', str(response.data))

        # Rating too low
        data['rating'] = 0
        response2 = self.client.post(self.review_list_url, data, **self.customer_headers)
        self.assertEqual(response2.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Rating must be between 1 and 5.', str(response2.data))

    # --- Role-Based Access Tests ---

    def test_anonymous_user_blocked(self):
        response = self.client.get(self.review_list_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_staff_user_blocked_completely(self):
        # List
        response = self.client.get(self.review_list_url, **self.staff_headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
        # Create
        data = {'product_id': 10, 'order_id': 200, 'rating': 5, 'content': 'Staff review'}
        response2 = self.client.post(self.review_list_url, data, **self.staff_headers)
        self.assertEqual(response2.status_code, status.HTTP_403_FORBIDDEN)

        # Retrieve
        response3 = self.client.get(self.review1_detail_url, **self.staff_headers)
        self.assertEqual(response3.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_can_list_and_retrieve_reviews(self):
        # List
        response = self.client.get(self.review_list_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Retrieve
        response2 = self.client.get(self.review1_detail_url, **self.customer_headers)
        self.assertEqual(response2.status_code, status.HTTP_200_OK)
        self.assertEqual(response2.data['content'], "Awesome product!")

    def test_admin_can_list_retrieve_and_delete_reviews(self):
        # List
        response = self.client.get(self.review_list_url, **self.admin_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Retrieve
        response2 = self.client.get(self.review1_detail_url, **self.admin_headers)
        self.assertEqual(response2.status_code, status.HTTP_200_OK)

        # Delete
        response3 = self.client.delete(self.review1_detail_url, **self.admin_headers)
        self.assertEqual(response3.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Review.objects.filter(id=self.review1.id).exists())

    def test_customer_cannot_delete_review(self):
        response = self.client.delete(self.review1_detail_url, **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_review_filtering_by_product_id(self):
        # Create another review
        Review.objects.create(
            user_id=102,
            product_id=33,
            order_id=46,
            rating=4,
            content="Nice!"
        )
        
        # Verify reviews count
        self.assertEqual(Review.objects.count(), 2)

        # Filter by product_id=22
        response = self.client.get(f"{self.review_list_url}?product_id=22", **self.customer_headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['product_id'], 22)
