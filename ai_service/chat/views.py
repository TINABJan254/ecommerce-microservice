"""
Chat API views for ai-service.

Provides endpoints for:
- POST /api/ai/chat/ - Chat with RAG chatbot
- GET /api/ai/recommendations/<user_id>/ - Get product recommendations
- GET /api/ai/health/ - Health check
"""

from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Conversation, Message
from .serializers import ChatRequestSerializer
from .services.rag_service import RAGService
from .utils.jwt_auth import JWTAuthentication

import logging

logger = logging.getLogger(__name__)


class ChatView(APIView):
    """
    POST /api/ai/chat/

    Process a chat message through the RAG pipeline.

    Request body:
        - message (str, required): The user's message
        - conversation_id (int, optional): ID of existing conversation to continue

    Response:
        - response (str): The AI-generated response
        - conversation_id (int): The conversation ID for follow-up messages
        - recommended_products (list): List of recommended products (if any)
    """

    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user_message = serializer.validated_data["message"]
        conversation_id = serializer.validated_data.get("conversation_id")
        user_id = request.user.id

        try:
            # Get or create conversation
            conversation = self._get_or_create_conversation(user_id, conversation_id)

            # Save user message
            Message.objects.create(
                conversation=conversation,
                role="user",
                content=user_message,
            )

            # Get conversation history for context
            history = self._get_conversation_history(conversation)

            # Process through RAG pipeline
            rag_service = RAGService()
            result = rag_service.chat(
                user_id=user_id,
                message=user_message,
                conversation_history=history,
            )

            # Save assistant response
            Message.objects.create(
                conversation=conversation,
                role="assistant",
                content=result["response"],
            )

            return Response(
                {
                    "response": result["response"],
                    "conversation_id": conversation.id,
                    "recommended_products": result.get("recommended_products", []),
                },
                status=status.HTTP_200_OK,
            )

        except Exception as e:
            logger.error(f"Chat error for user {user_id}: {e}", exc_info=True)
            return Response(
                {"error": "Xin lỗi, hệ thống đang gặp sự cố. Vui lòng thử lại sau."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def _get_or_create_conversation(self, user_id: int, conversation_id: int = None) -> Conversation:
        """Get existing conversation or create a new one."""
        if conversation_id:
            try:
                conversation = Conversation.objects.get(id=conversation_id, user_id=user_id)
                return conversation
            except Conversation.DoesNotExist:
                logger.warning(
                    f"Conversation {conversation_id} not found for user {user_id}, creating new."
                )

        return Conversation.objects.create(user_id=user_id)

    def _get_conversation_history(self, conversation: Conversation, max_messages: int = 10) -> list:
        """Get recent messages from conversation for context."""
        messages = (
            conversation.messages.order_by("-created_at")[:max_messages]
        )
        # Reverse to get chronological order (oldest first), exclude the latest user message
        history = [
            {"role": msg.role, "content": msg.content}
            for msg in reversed(list(messages)[1:])  # Skip the just-saved user message
        ]
        return history


class RecommendationView(APIView):
    """
    GET /api/ai/recommendations/<user_id>/

    Get personalized product recommendations for a user.

    Response:
        - recommendations (list): List of recommended products
        - summary (str): AI-generated personalized summary
    """

    authentication_classes = [JWTAuthentication]
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id):
        # Only allow users to get their own recommendations (or admin)
        if request.user.id != user_id and request.user.role != "ADMIN":
            return Response(
                {"error": "Bạn không có quyền xem gợi ý của người dùng khác."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            limit = int(request.query_params.get("limit", 5))
            limit = min(limit, 20)  # Cap at 20

            rag_service = RAGService()
            result = rag_service.get_recommendations(user_id=user_id, limit=limit)

            return Response(result, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Recommendation error for user {user_id}: {e}", exc_info=True)
            return Response(
                {"error": "Không thể tạo gợi ý lúc này. Vui lòng thử lại sau."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class HealthCheckView(APIView):
    """
    GET /api/ai/health/

    Check health status of ai-service and its dependencies.

    Response:
        - neo4j: 'healthy' | 'unhealthy'
        - ollama: 'healthy' | 'unhealthy'
        - overall: 'healthy' | 'degraded'
    """

    permission_classes = [AllowAny]

    def get(self, request):
        try:
            rag_service = RAGService()
            health = rag_service.health_check()
            http_status = (
                status.HTTP_200_OK
                if health["overall"] == "healthy"
                else status.HTTP_503_SERVICE_UNAVAILABLE
            )
            return Response(health, status=http_status)
        except Exception as e:
            logger.error(f"Health check error: {e}")
            return Response(
                {"neo4j": "unhealthy", "ollama": "unhealthy", "overall": "unhealthy"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
