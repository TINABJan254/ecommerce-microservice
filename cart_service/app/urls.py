from django.urls import path
from app.views import (
    CartCreateView,
    UserCartView,
    CartItemView,
    CartItemDetailView,
    CartClearView
)

urlpatterns = [
    path('carts/', CartCreateView.as_view(), name='cart-create'),
    path('carts/me/', UserCartView.as_view(), name='cart-me'),
    path('carts/me/items/', CartItemView.as_view(), name='cart-item-add'),
    path('carts/me/items/<int:item_id>/', CartItemDetailView.as_view(), name='cart-item-detail'),
    path('carts/me/clear/', CartClearView.as_view(), name='cart-clear'),
]
