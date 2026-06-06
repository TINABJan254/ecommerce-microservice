from django.urls import path, include
from rest_framework.routers import DefaultRouter
from app.views import (
    UserRegisterView,
    UserLoginView,
    UserLogoutView,
    TokenRefreshView,
    UserProfileView,
    AdminUserViewSet
)

router = DefaultRouter()
router.register(r'admin/users', AdminUserViewSet, basename='admin-users')

urlpatterns = [
    path('users/register/', UserRegisterView.as_view(), name='user-register'),
    path('users/login/', UserLoginView.as_view(), name='user-login'),
    path('users/logout/', UserLogoutView.as_view(), name='user-logout'),
    path('users/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('users/me/', UserProfileView.as_view(), name='user-profile'),
    path('', include(router.urls)),
]
