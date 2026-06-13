import logging
import time
import jwt
import requests
from django.conf import settings
from django.http import HttpResponse, JsonResponse
from django.core.cache import cache
from django.views import View

logger = logging.getLogger(__name__)

class GatewayView(View):
    """
    API Gateway Catch-All View.
    Handles rate limiting, JWT validation, basic role authorization,
    and forwards requests to downstream microservices.
    """
    def dispatch(self, request, *args, **kwargs):
        path = kwargs.get('path', '')
        return self.handle_proxy(request, path)

    def handle_proxy(self, request, path):
        start_time = time.time()
        method = request.method
        ip_address = self.get_client_ip(request)

        logger.info(f"Incoming request: {method} /{path} from IP {ip_address}")

        # 1. Rate Limiting Check
        if self.is_rate_limited(ip_address):
            logger.warning(f"Rate limit exceeded for IP: {ip_address}")
            return JsonResponse(
                {'error': 'Too many requests. Please try again later.'},
                status=429
            )

        # 2. Match Routing Destination
        service_url = self.get_service_url(path)
        if not service_url:
            logger.warning(f"No routing found for path: {path}")
            return JsonResponse(
                {'error': 'No service found for the requested path'},
                status=404
            )

        # 3. JWT Verification & Authorization check
        user_payload = None
        if not self.is_public_path(method, path):
            auth_header = request.headers.get('Authorization')
            if not auth_header:
                return JsonResponse(
                    {'error': 'Authentication credentials were not provided.'},
                    status=401
                )

            success, payload_or_err = self.validate_jwt(auth_header)
            if not success:
                return JsonResponse(
                    {'error': payload_or_err},
                    status=401
                )
            
            user_payload = payload_or_err
            role = user_payload.get('role')

            # Basic role authorization check
            if not self.is_authorized(method, path, role):
                logger.warning(f"User {user_payload.get('user_id')} with role {role} denied access to {method} /{path}")
                return JsonResponse(
                    {'error': 'You do not have permission to perform this action.'},
                    status=403
                )

        # 4. Construct Destination URL and Forward Request
        destination_url = f"{service_url}{path}"
        query_string = request.META.get('QUERY_STRING')
        if query_string:
            destination_url += f"?{query_string}"

        # Clean hop-by-hop headers
        headers = {}
        for key, value in request.headers.items():
            if key.lower() not in ['host', 'content-length', 'connection']:
                headers[key] = value

        # Forward user info headers if authenticated
        if user_payload:
            headers['X-User-Id'] = str(user_payload.get('user_id', ''))
            headers['X-User-Role'] = str(user_payload.get('role', ''))
            headers['X-User-Email'] = str(user_payload.get('email', ''))
            headers['X-User-Username'] = str(user_payload.get('username', ''))

        try:
            # AI service needs longer timeout for LLM inference
            req_timeout = 60.0 if path.startswith('api/ai/') else 5.0
            response = requests.request(
                method=method,
                url=destination_url,
                headers=headers,
                data=request.body,
                timeout=req_timeout
            )
        except requests.RequestException as e:
            logger.error(f"Failed to connect to downstream service {destination_url}: {str(e)}")
            return JsonResponse(
                {'error': 'Service temporarily unavailable.'},
                status=503
            )

        duration = time.time() - start_time
        logger.info(f"Proxied {method} /{path} -> {destination_url} in {duration:.4f}s. Response status: {response.status_code}")

        # 5. Build and Return Response
        django_response = HttpResponse(
            response.content,
            status=response.status_code,
            content_type=response.headers.get('Content-Type')
        )

        # Copy non-hop-by-hop response headers
        for key, value in response.headers.items():
            if key.lower() not in ['content-length', 'transfer-encoding', 'connection']:
                django_response[key] = value

        return django_response

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

    def is_rate_limited(self, ip_address):
        # Limit requests per minute based on settings (default to 100)
        rate_limit = getattr(settings, 'RATE_LIMIT', 100)
        key = f"rate_limit_{ip_address}"
        current_count = cache.get(key, 0)
        if current_count >= rate_limit:
            return True
        cache.set(key, current_count + 1, timeout=60)
        return False

    def get_service_url(self, path):
        if path.startswith('api/users/') or path.startswith('api/admin/users/'):
            return settings.USER_SERVICE_URL
        elif path.startswith('api/products/') or path.startswith('api/categories/'):
            return settings.PRODUCT_SERVICE_URL
        elif path.startswith('api/carts/'):
            return settings.CART_SERVICE_URL
        elif path.startswith('api/orders/'):
            return settings.ORDER_SERVICE_URL
        elif path.startswith('api/payments/'):
            return settings.PAYMENT_SERVICE_URL
        elif path.startswith('api/shipments/'):
            return settings.SHIPPING_SERVICE_URL
        elif path.startswith('api/reviews/'):
            return settings.COMMENT_RATE_SERVICE_URL
        elif path.startswith('api/ai/'):
            return settings.AI_SERVICE_URL
        return None

    def is_public_path(self, method, path):
        clean_path = path.strip('/')
        
        # Public auth & registration routes
        if clean_path in ['api/users/register', 'api/users/login', 'api/users/refresh']:
            return True
            
        # Public catalog GET views
        if method == 'GET':
            if clean_path.startswith('api/products') or clean_path.startswith('api/categories'):
                return True

        # AI health check is public
        if method == 'GET' and clean_path == 'api/ai/health':
            return True
                
        return False

    def validate_jwt(self, auth_header):
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return False, 'Invalid authorization header format. Must be Bearer <token>'
            
        token = parts[1]
        try:
            payload = jwt.decode(token, settings.JWT_SETTINGS['SECRET_KEY'], algorithms=['HS256'])
            return True, payload
        except jwt.ExpiredSignatureError:
            return False, 'Access token has expired.'
        except jwt.PyJWTError:
            return False, 'Invalid access token.'

    def is_authorized(self, method, path, role):
        clean_path = path.strip('/')
        
        if role == 'ADMIN':
            return True
            
        if role == 'STAFF':
            # Profile and logout
            if clean_path in ['api/users/me', 'api/users/logout']:
                return True
            # Catalog products CRUD
            if clean_path.startswith('api/products'):
                return True
            # Catalog categories GET only
            if clean_path.startswith('api/categories') and method == 'GET':
                return True
            # AI chat access
            if clean_path.startswith('api/ai/'):
                return method in ['GET', 'POST']
            return False
            
        if role == 'CUSTOMER':
            if clean_path in ['api/users/me', 'api/users/logout']:
                return True
            if clean_path.startswith('api/products') or clean_path.startswith('api/categories'):
                return method == 'GET'
            if clean_path.startswith('api/carts'):
                return True
            if clean_path.startswith('api/orders'):
                return method in ['GET', 'POST']
            if clean_path.startswith('api/payments'):
                return method == 'POST'
            if clean_path.startswith('api/shipments'):
                return method == 'GET' and 'api/shipments/order' in clean_path
            if clean_path.startswith('api/reviews'):
                return method in ['GET', 'POST']
            # AI chat access
            if clean_path.startswith('api/ai/'):
                return method in ['GET', 'POST']
            return False
            
        return False
