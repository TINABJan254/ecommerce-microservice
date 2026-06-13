import jwt
from django.conf import settings
from rest_framework import authentication, exceptions


class SimpleUser:
    """
    A stateless representation of the authenticated user
    decoded from the JWT payload.
    """
    def __init__(self, payload):
        self.id = payload.get('user_id')
        self.username = payload.get('username')
        self.email = payload.get('email')
        self.role = payload.get('role')

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False


class JWTAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None

        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return None

        token = parts[1]
        try:
            # Decode using shared JWT_SETTINGS SECRET_KEY
            payload = jwt.decode(
                token,
                settings.JWT_SETTINGS['SECRET_KEY'],
                algorithms=['HS256'],
            )
        except jwt.ExpiredSignatureError:
            raise exceptions.AuthenticationFailed('Access token has expired')
        except jwt.PyJWTError:
            raise exceptions.AuthenticationFailed('Invalid access token')

        user = SimpleUser(payload)
        return (user, None)
