from rest_framework import serializers
from chat.models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ['id', 'role', 'content', 'created_at']
        read_only_fields = ['id', 'created_at']


class ConversationSerializer(serializers.ModelSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta:
        model = Conversation
        fields = ['id', 'user_id', 'messages', 'created_at', 'updated_at']
        read_only_fields = ['id', 'user_id', 'created_at', 'updated_at']


class ChatRequestSerializer(serializers.Serializer):
    """Validates incoming chat requests."""
    message = serializers.CharField(
        max_length=2000,
        help_text="The user's chat message.",
    )
    conversation_id = serializers.IntegerField(
        required=False,
        allow_null=True,
        help_text="Optional ID of an existing conversation to continue.",
    )


class ChatResponseSerializer(serializers.Serializer):
    """Structures the chat response sent back to the client."""
    response = serializers.CharField(
        help_text="The assistant's reply.",
    )
    conversation_id = serializers.IntegerField(
        help_text="The conversation ID (new or existing).",
    )
    recommended_products = serializers.ListField(
        child=serializers.DictField(),
        required=False,
        allow_null=True,
        help_text="Optional list of recommended product objects.",
    )
