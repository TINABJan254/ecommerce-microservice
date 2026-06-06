from rest_framework import permissions

class ReviewPermission(permissions.BasePermission):
    """
    Enforces authorization rules for Reviews:
    - CUSTOMER role can create and view reviews.
    - ADMIN role can view all reviews and delete reviews.
    - STAFF role is blocked from any CRUD access.
    - Unauthenticated requests are denied access.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
            
        role = getattr(request.user, 'role', None)
        if role == 'STAFF':
            return False
            
        if view.action == 'destroy':
            return role == 'ADMIN'
            
        if view.action == 'create':
            return role == 'CUSTOMER'
            
        # For list and retrieve
        return role in ['CUSTOMER', 'ADMIN']
