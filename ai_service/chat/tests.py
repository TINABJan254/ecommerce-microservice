import jwt
from django.conf import settings
from rest_framework import status
from rest_framework.test import APITestCase
from chat.models import Conversation, Message


class ConversationModelTests(APITestCase):
    """Basic model tests for Conversation and Message."""

    def setUp(self):
        self.conversation = Conversation.objects.create(user_id=1)
        self.user_message = Message.objects.create(
            conversation=self.conversation,
            role='user',
            content='Xin chào, tôi muốn tìm sản phẩm',
        )
        self.assistant_message = Message.objects.create(
            conversation=self.conversation,
            role='assistant',
            content='Chào bạn! Tôi có thể giúp bạn tìm sản phẩm.',
        )

    def get_auth_headers(self, role, user_id=1, username='testuser'):
        payload = {
            'user_id': user_id,
            'username': username,
            'email': f'{username}@example.com',
            'role': role,
        }
        token = jwt.encode(
            payload,
            settings.JWT_SETTINGS['SECRET_KEY'],
            algorithm='HS256',
        )
        return {
            'HTTP_AUTHORIZATION': f'Bearer {token}',
        }

    def test_conversation_creation(self):
        self.assertEqual(self.conversation.user_id, 1)
        self.assertIsNotNone(self.conversation.created_at)
        self.assertIsNotNone(self.conversation.updated_at)

    def test_message_creation(self):
        self.assertEqual(self.user_message.role, 'user')
        self.assertEqual(self.assistant_message.role, 'assistant')
        self.assertIsNotNone(self.user_message.created_at)

    def test_conversation_has_messages(self):
        messages = self.conversation.messages.all()
        self.assertEqual(messages.count(), 2)

    def test_message_ordering(self):
        """Messages should be ordered by created_at ascending."""
        messages = list(self.conversation.messages.all())
        self.assertEqual(messages[0].role, 'user')
        self.assertEqual(messages[1].role, 'assistant')

    def test_conversation_str(self):
        expected = f"Conversation {self.conversation.id} - User 1"
        self.assertEqual(str(self.conversation), expected)

    def test_message_str(self):
        result = str(self.user_message)
        self.assertTrue(result.startswith('[user]'))

    def test_cascade_delete(self):
        """Deleting a conversation should delete its messages."""
        conv_id = self.conversation.id
        self.conversation.delete()
        self.assertEqual(Message.objects.filter(conversation_id=conv_id).count(), 0)
