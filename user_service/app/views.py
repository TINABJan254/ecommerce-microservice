from rest_framework import views, generics, status, viewsets, permissions
from rest_framework.response import Response
from django.utils import timezone
from app.models import User, RefreshToken, Role
from app.serializers import UserSerializer, UserRegisterSerializer, UserLoginSerializer, AdminUserSerializer
from app.jwt_utils import generate_access_token, generate_refresh_token, hash_token
from app.integrations import create_user_cart
from app.pagination import OptionalPageNumberPagination

class IsAdminUserRole(permissions.BasePermission):
    """
    Custom permission to only allow Admins to access the view.
    """
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == Role.ADMIN

class UserRegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Trigger automatic cart creation (graceful HTTP call)
        create_user_cart(user.id)
        
        # Return serialized user response
        user_data = UserSerializer(user).data
        return Response(user_data, status=status.HTTP_201_CREATED)

class UserLoginView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        
        access_token = generate_access_token(user)
        refresh_token = generate_refresh_token(user)
        
        return Response({
            'access': access_token,
            'refresh': refresh_token,
            'user': UserSerializer(user).data
        }, status=status.HTTP_200_OK)

class UserLogoutView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'Refresh token is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        token_hash = hash_token(refresh_token)
        try:
            db_token = RefreshToken.objects.get(token_hash=token_hash)
            db_token.delete()
            return Response({'message': 'Logged out successfully'}, status=status.HTTP_200_OK)
        except RefreshToken.DoesNotExist:
            return Response({'error': 'Invalid refresh token'}, status=status.HTTP_400_BAD_REQUEST)

class TokenRefreshView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response({'error': 'Refresh token is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        token_hash = hash_token(refresh_token)
        try:
            db_token = RefreshToken.objects.get(token_hash=token_hash)
            # Check expiration
            if db_token.expires_at < timezone.now():
                db_token.delete()
                return Response({'error': 'Refresh token has expired'}, status=status.HTTP_401_UNAUTHORIZED)
                
            # Generate new access token
            access_token = generate_access_token(db_token.user)
            return Response({
                'access': access_token
            }, status=status.HTTP_200_OK)
            
        except RefreshToken.DoesNotExist:
            return Response({'error': 'Invalid refresh token'}, status=status.HTTP_401_UNAUTHORIZED)

class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user

class AdminUserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-created_at')
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminUserRole]
    pagination_class = OptionalPageNumberPagination
