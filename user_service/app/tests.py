import datetime
from django.urls import reverse
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Role, RefreshToken
from app.jwt_utils import hash_token

User = get_user_model()

class UserAuthTests(APITestCase):
    def setUp(self):
        self.register_url = reverse('user-register')
        self.login_url = reverse('user-login')
        self.logout_url = reverse('user-logout')
        self.refresh_url = reverse('token-refresh')
        self.profile_url = reverse('user-profile')
        
        self.user_data = {
            'username': 'testcustomer',
            'email': 'customer@example.com',
            'password': 'password123',
            'full_name': 'Test Customer',
            'phone_number': '123456789'
        }
        # Create a user to test login
        self.existing_user = User.objects.create_user(
            username='existinguser',
            email='existing@example.com',
            password='password123',
            role=Role.CUSTOMER
        )
        
        self.admin_user = User.objects.create_user(
            username='adminuser',
            email='admin@example.com',
            password='adminpassword',
            role=Role.ADMIN
        )

    def test_register_user_success(self):
        response = self.client.post(self.register_url, self.user_data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['username'], self.user_data['username'])
        self.assertEqual(response.data['email'], self.user_data['email'])
        self.assertEqual(response.data['role'], Role.CUSTOMER)
        self.assertNotIn('password', response.data)

    def test_register_user_duplicate_username(self):
        duplicate_data = self.user_data.copy()
        duplicate_data['username'] = 'existinguser'
        response = self.client.post(self.register_url, duplicate_data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_user_short_password(self):
        short_pwd_data = self.user_data.copy()
        short_pwd_data['username'] = 'newuser'
        short_pwd_data['email'] = 'new@example.com'
        short_pwd_data['password'] = '12345'
        response = self.client.post(self.register_url, short_pwd_data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_success(self):
        login_data = {
            'username': 'existinguser',
            'password': 'password123'
        }
        response = self.client.post(self.login_url, login_data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)
        self.assertEqual(response.data['user']['username'], 'existinguser')

    def test_login_invalid_credentials(self):
        login_data = {
            'username': 'existinguser',
            'password': 'wrongpassword'
        }
        response = self.client.post(self.login_url, login_data)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_token_refresh_success(self):
        from app.jwt_utils import generate_refresh_token
        raw_refresh = generate_refresh_token(self.existing_user)
        
        response = self.client.post(self.refresh_url, {'refresh': raw_refresh})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)

    def test_token_refresh_expired(self):
        raw_refresh = 'expired_raw_token'
        expires_at = timezone.now() - datetime.timedelta(days=1)
        RefreshToken.objects.create(
            user=self.existing_user,
            token_hash=hash_token(raw_refresh),
            expires_at=expires_at
        )
        response = self.client.post(self.refresh_url, {'refresh': raw_refresh})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_retrieve_unauthenticated(self):
        response = self.client.get(self.profile_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_profile_retrieve_authenticated(self):
        from app.jwt_utils import generate_access_token
        access_token = generate_access_token(self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        
        response = self.client.get(self.profile_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'existinguser')

    def test_profile_update_authenticated(self):
        from app.jwt_utils import generate_access_token
        access_token = generate_access_token(self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        
        update_data = {'full_name': 'New Updated Name', 'role': Role.ADMIN}
        response = self.client.patch(self.profile_url, update_data)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['full_name'], 'New Updated Name')
        self.assertEqual(response.data['role'], Role.CUSTOMER)

    def test_admin_crud_as_admin(self):
        from app.jwt_utils import generate_access_token
        access_token = generate_access_token(self.admin_user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        
        list_url = reverse('admin-users-list')
        response = self.client.get(list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data), 2)

        new_user_data = {
            'username': 'newstaff',
            'email': 'staff@example.com',
            'password': 'staffpassword',
            'role': Role.STAFF,
            'is_active': True
        }
        response = self.client.post(list_url, new_user_data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['username'], 'newstaff')
        self.assertEqual(response.data['role'], Role.STAFF)

    def test_admin_crud_as_customer_denied(self):
        from app.jwt_utils import generate_access_token
        access_token = generate_access_token(self.existing_user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        
        list_url = reverse('admin-users-list')
        response = self.client.get(list_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
