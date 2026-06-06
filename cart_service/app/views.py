import requests
from rest_framework import views, status, permissions, exceptions
from rest_framework.response import Response
from django.conf import settings
from app.models import Cart, CartItem
from app.serializers import CartSerializer

def get_product_details(product_id: int) -> dict:
    url = f"{settings.PRODUCT_SERVICE_URL}{product_id}/"
    try:
        response = requests.get(url, timeout=2.0)
        if response.status_code == 200:
            return response.json()
        elif response.status_code == 404:
            raise exceptions.ValidationError("Product not found")
        else:
            raise exceptions.ValidationError("Failed to verify product details from product-service")
    except requests.exceptions.RequestException as e:
        raise exceptions.ValidationError(f"Could not connect to product-service: {str(e)}")

class CartCreateView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        user_id = request.data.get('user_id')
        if not user_id:
            return Response({'error': 'user_id is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        cart, created = Cart.objects.get_or_create(user_id=user_id)
        serializer = CartSerializer(cart)
        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(serializer.data, status=status_code)

class UserCartView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user_id=request.user.id)
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

class CartItemView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        product_id = request.data.get('product_id')
        quantity = request.data.get('quantity', 1)
        
        if not product_id:
            return Response({'error': 'product_id is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            quantity = int(quantity)
            if quantity <= 0:
                return Response({'error': 'quantity must be positive'}, status=status.HTTP_400_BAD_REQUEST)
        except ValueError:
            return Response({'error': 'quantity must be an integer'}, status=status.HTTP_400_BAD_REQUEST)
            
        cart, _ = Cart.objects.get_or_create(user_id=request.user.id)
        
        # Verify product and get current price from product-service
        product_data = get_product_details(product_id)
        price = product_data.get('price')
        if price is None:
            return Response({'error': 'Product price could not be retrieved'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Get or create item in cart
        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product_id=product_id,
            defaults={'quantity': quantity, 'price': price}
        )
        
        if not created:
            item.quantity += quantity
            item.price = price  # Update price to the latest verified price
            item.save()
            
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

class CartItemDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, item_id):
        return self.patch(request, item_id)

    def patch(self, request, item_id):
        quantity = request.data.get('quantity')
        if quantity is None:
            return Response({'error': 'quantity is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        try:
            quantity = int(quantity)
        except ValueError:
            return Response({'error': 'quantity must be an integer'}, status=status.HTTP_400_BAD_REQUEST)
            
        cart, _ = Cart.objects.get_or_create(user_id=request.user.id)
        
        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
        except CartItem.DoesNotExist:
            return Response({'error': 'Cart item not found'}, status=status.HTTP_404_NOT_FOUND)
            
        if quantity <= 0:
            item.delete()
        else:
            item.quantity = quantity
            item.save()
            
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, item_id):
        cart, _ = Cart.objects.get_or_create(user_id=request.user.id)
        try:
            item = CartItem.objects.get(id=item_id, cart=cart)
            item.delete()
        except CartItem.DoesNotExist:
            return Response({'error': 'Cart item not found'}, status=status.HTTP_404_NOT_FOUND)
            
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)

class CartClearView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request):
        cart, _ = Cart.objects.get_or_create(user_id=request.user.id)
        cart.items.all().delete()
        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)
