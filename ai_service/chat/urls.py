from django.urls import path

from .views import ChatView, RecommendationView, HealthCheckView

urlpatterns = [
    # POST api/ai/chat/ → ChatView
    path('chat/', ChatView.as_view(), name='chat'),

    # GET api/ai/recommendations/<int:user_id>/ → RecommendationView
    path('recommendations/<int:user_id>/', RecommendationView.as_view(), name='recommendations'),

    # GET api/ai/health/ → HealthCheckView
    path('health/', HealthCheckView.as_view(), name='health-check'),
]
