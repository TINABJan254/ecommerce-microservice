import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

def create_user_cart(user_id: int) -> bool:
    """
    Attempt to notify the cart service to create a cart for the newly registered user.
    If the cart service is down or doesn't exist yet, log a warning and return False.
    This allows user-service to develop independently without blockages.
    """
    url = settings.CART_SERVICE_URL
    payload = {
        "user_id": user_id
    }
    
    try:
        # Set a short timeout so registration is not delayed if the service is down
        response = requests.post(url, json=payload, timeout=2.0)
        if response.status_code in (200, 201):
            logger.info(f"Successfully created cart for user {user_id} in cart-service.")
            return True
        else:
            logger.warning(
                f"Failed to create cart for user {user_id}. Cart service returned status {response.status_code}: {response.text}"
            )
            return False
    except requests.exceptions.RequestException as e:
        logger.warning(
            f"Could not connect to cart-service at {url} to create cart for user {user_id}. "
            f"Error: {e}. (This is expected if cart-service is not yet running.)"
        )
        return False
