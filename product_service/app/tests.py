import jwt
from django.urls import reverse
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from app.models import Category, Product

class ProductServiceTests(APITestCase):
    def setUp(self):
        # Setup category and products
        self.category1 = Category.objects.create(name='Electronics', description='Gadgets')
        self.category2 = Category.objects.create(name='Books', description='Novels')
        
        self.product1 = Product.objects.create(
            name='Smartphone',
            price=500.00,
            sku='ELEC-001',
            category=self.category1,
            brand='BrandX'
        )
        self.product2 = Product.objects.create(
            name='Python Guide',
            price=45.50,
            sku='BOOK-001',
            category=self.category2,
            brand='PublisherY'
        )
        self.product3 = Product.objects.create(
            name='Laptop',
            price=1200.00,
            sku='ELEC-002',
            category=self.category1,
            brand='BrandX'
        )
        
        self.category_list_url = reverse('category-list')
        self.category_detail_url = reverse('category-detail', args=[self.category1.id])
        self.product_list_url = reverse('product-list')
        self.product_detail_url = reverse('product-detail', args=[self.product1.id])

    def get_auth_headers(self, role, user_id=1, username='testuser'):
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

    # --- Category Tests ---
    def test_anonymous_can_list_categories(self):
        response = self.client.get(self.category_list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_customer_cannot_create_category(self):
        headers = self.get_auth_headers('CUSTOMER')
        response = self.client.post(self.category_list_url, {'name': 'NewCat'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_staff_cannot_create_category(self):
        headers = self.get_auth_headers('STAFF')
        response = self.client.post(self.category_list_url, {'name': 'NewCat'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_create_category(self):
        headers = self.get_auth_headers('ADMIN')
        response = self.client.post(self.category_list_url, {'name': 'Clothing'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Category.objects.filter(name='Clothing').count(), 1)

    def test_admin_can_update_category(self):
        headers = self.get_auth_headers('ADMIN')
        response = self.client.put(self.category_detail_url, {'name': 'Electro-Gadgets'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.category1.refresh_from_db()
        self.assertEqual(self.category1.name, 'Electro-Gadgets')

    # --- Product Tests ---
    def test_anonymous_can_list_products(self):
        response = self.client.get(self.product_list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 3)

    def test_search_product_by_name(self):
        response = self.client.get(f"{self.product_list_url}?search=smart")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['name'], 'Smartphone')

    def test_filter_product_by_category(self):
        response = self.client.get(f"{self.product_list_url}?category={self.category1.slug}")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_filter_product_by_price_range(self):
        response = self.client.get(f"{self.product_list_url}?min_price=100&max_price=600")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['name'], 'Smartphone')

    def test_customer_cannot_create_product(self):
        headers = self.get_auth_headers('CUSTOMER')
        data = {
            'name': 'New Product',
            'price': 10.00,
            'sku': 'NEW-001',
            'category': self.category1.id
        }
        response = self.client.post(self.product_list_url, data, **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_staff_can_create_product(self):
        headers = self.get_auth_headers('STAFF')
        data = {
            'name': 'Staff Added Product',
            'price': 20.00,
            'sku': 'STAFF-001',
            'category': self.category1.id
        }
        response = self.client.post(self.product_list_url, data, **headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_staff_cannot_update_product(self):
        headers = self.get_auth_headers('STAFF')
        response = self.client.put(self.product_detail_url, {'name': 'Staff Mod'}, **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_update_product(self):
        headers = self.get_auth_headers('ADMIN')
        data = {
            'name': 'Admin Mod Product',
            'price': 499.99,
            'sku': self.product1.sku,
            'category': self.category1.id
        }
        response = self.client.put(self.product_detail_url, data, **headers)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.product1.refresh_from_db()
        self.assertEqual(self.product1.name, 'Admin Mod Product')
        self.assertEqual(float(self.product1.price), 499.99)

    def test_staff_can_create_product_with_category_id(self):
        headers = self.get_auth_headers('STAFF')
        data = {
            'name': 'Staff Added Product 2',
            'price': 25.00,
            'sku': 'STAFF-002',
            'category_id': self.category1.id
        }
        response = self.client.post(self.product_list_url, data, **headers)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Product.objects.filter(sku='STAFF-002').count(), 1)
