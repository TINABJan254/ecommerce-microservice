import datetime
import hashlib
import jwt
import secrets
from django.conf import settings
from django.utils import timezone
from app.models import User, RefreshToken

def hash_token(token: str) -> str:
    """Hash a token string using SHA256."""
    return hashlib.sha256(token.encode('utf-8')).hexdigest()

def generate_access_token(user: User) -> str:
    """Generate a JWT access token for a user."""
    lifetime = settings.JWT_SETTINGS['ACCESS_TOKEN_LIFETIME_MINUTES']
    expiration = timezone.now() + datetime.timedelta(minutes=lifetime)
    
    payload = {
        'user_id': user.id,
        'username': user.username,
        'email': user.email,
        'role': user.role,
        'exp': int(expiration.timestamp()),
        'iat': int(timezone.now().timestamp()),
    }
    
    token = jwt.encode(payload, settings.JWT_SETTINGS['SECRET_KEY'], algorithm='HS256')
    return token

def generate_refresh_token(user: User) -> str:
    """
    Generate a raw refresh token, save its SHA256 hash in the database,
    and return the raw token.
    """
    raw_token = secrets.token_hex(32)
    token_hash = hash_token(raw_token)
    
    lifetime = settings.JWT_SETTINGS['REFRESH_TOKEN_LIFETIME_DAYS']
    expires_at = timezone.now() + datetime.timedelta(days=lifetime)
    
    # Save token hash to database
    RefreshToken.objects.create(
        user=user,
        token_hash=token_hash,
        expires_at=expires_at
    )
    
    return raw_token

def decode_access_token(token: str) -> dict:
    """
    Verify and decode a JWT access token.
    Raises jwt.PyJWTError subclasses on failure.
    """
    secret_key = settings.JWT_SETTINGS['SECRET_KEY']
    return jwt.decode(token, secret_key, algorithms=['HS256'])
