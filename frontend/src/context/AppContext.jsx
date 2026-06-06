import React, { createContext, useState, useEffect, useContext } from 'react';

const AppContext = createContext();

const decodeToken = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const AppProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('accessToken') || null);
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem('refreshToken') || null);
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState({ items: [], total_amount: '0.00' });
  const [alert, setAlert] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // Trigger toast alert notification
  const triggerAlert = (message, type = 'success') => {
    setAlert({ message, type });
    setTimeout(() => {
      setAlert(null);
    }, 4000);
  };

  // Decode user information from token whenever it changes
  useEffect(() => {
    if (token) {
      const decoded = decodeToken(token);
      if (decoded) {
        setUser({
          id: decoded.user_id,
          username: decoded.username,
          email: decoded.email,
          role: decoded.role,
        });
      } else {
        logoutUser();
      }
    } else {
      setUser(null);
    }
  }, [token]);

  // Sync token to API calls and refresh cart on startup
  useEffect(() => {
    if (token && user && user.role === 'CUSTOMER') {
      refreshCart();
    } else {
      setCart({ items: [], total_amount: '0.00' });
    }
  }, [token, user]);

  const loginUser = (accessToken, refToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refToken);
    setToken(accessToken);
    setRefreshToken(refToken);
    triggerAlert('Logged in successfully!', 'success');
  };

  const logoutUser = async () => {
    // Attempt blacklisting refresh token on logout (graceful warning on down user_service)
    if (token && refreshToken) {
      try {
        await fetch('/api/users/logout/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
      } catch (e) {
        console.warn('Could not contact logout backend service', e);
      }
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    setToken(null);
    setRefreshToken(null);
    setUser(null);
    setCart({ items: [], total_amount: '0.00' });
    triggerAlert('Logged out successfully.', 'info');
  };

  const logoutRef = React.useRef(logoutUser);
  logoutRef.current = logoutUser;

  // Global fetch interceptor to handle automatic token refresh on 401 response
  useEffect(() => {
    const originalFetch = window.fetch;

    window.fetch = async (url, options = {}) => {
      // Avoid intercepting the refresh token request itself to prevent recursion
      if (typeof url === 'string' && url.includes('/api/users/refresh/')) {
        return originalFetch(url, options);
      }

      let response = await originalFetch(url, options);

      // If unauthorized (401), attempt to refresh the token
      if (response.status === 401) {
        const storedRefreshToken = localStorage.getItem('refreshToken');
        if (storedRefreshToken) {
          try {
            const refreshResponse = await originalFetch('/api/users/refresh/', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ refresh: storedRefreshToken }),
            });

            if (refreshResponse.status === 200) {
              const refreshData = await refreshResponse.json();
              const newAccessToken = refreshData.access;

              // Save new access token
              localStorage.setItem('accessToken', newAccessToken);
              setToken(newAccessToken);

              // Retry the original request with the new access token
              const headers = { ...options.headers };
              headers['Authorization'] = `Bearer ${newAccessToken}`;

              // Retry the original fetch
              response = await originalFetch(url, { ...options, headers });
            } else {
              // Refresh token is invalid or expired, log out
              logoutRef.current();
            }
          } catch (err) {
            console.error('Failed to automatically refresh access token:', err);
            logoutRef.current();
          }
        } else {
          logoutRef.current();
        }
      }

      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [token, refreshToken]);

  // --- Cart Actions ---
  const refreshCart = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/carts/me/', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.status === 200) {
        const data = await response.json();
        setCart(data);
      } else if (response.status === 401) {
        logoutUser();
      }
    } catch (e) {
      console.error('Failed to connect to cart service', e);
    }
  };

  const addToCart = async (productId, quantity = 1) => {
    if (!token) {
      triggerAlert('Please login to add items to cart.', 'warning');
      return false;
    }
    try {
      const response = await fetch('/api/carts/me/items/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ product_id: productId, quantity }),
      });
      const data = await response.json();
      if (response.status === 201 || response.status === 200) {
        triggerAlert('Item added to cart!', 'success');
        refreshCart();
        return true;
      } else {
        triggerAlert(data.error || 'Failed to add item.', 'error');
        return false;
      }
    } catch (e) {
      triggerAlert('Could not connect to cart service.', 'error');
      return false;
    }
  };

  const updateCartQty = async (itemId, quantity) => {
    if (!token) return;
    try {
      const response = await fetch(`/api/carts/me/items/${itemId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      });
      if (response.status === 200) {
        refreshCart();
      } else {
        const data = await response.json();
        triggerAlert(data.error || 'Failed to update quantity.', 'error');
      }
    } catch (e) {
      triggerAlert('Could not connect to cart service.', 'error');
    }
  };

  const removeFromCart = async (itemId) => {
    if (!token) return;
    try {
      const response = await fetch(`/api/carts/me/items/${itemId}/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.status === 200) {
        triggerAlert('Item removed from cart.', 'info');
        refreshCart();
      } else {
        triggerAlert('Failed to remove item.', 'error');
      }
    } catch (e) {
      triggerAlert('Could not connect to cart service.', 'error');
    }
  };

  const clearCart = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/carts/me/clear/', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.status === 200) {
        refreshCart();
      }
    } catch (e) {
      console.error('Failed to clear cart', e);
    }
  };

  const checkoutCart = async (shippingAddress, note = '') => {
    if (!token) return { success: false, error: 'Login required' };
    try {
      const response = await fetch('/api/orders/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ shipping_address: shippingAddress, note }),
      });
      const data = await response.json();
      if (response.status === 201) {
        triggerAlert('Order placed successfully!', 'success');
        setCart({ items: [], total_amount: '0.00' }); // Clear local state immediately
        return { success: true, order: data };
      } else {
        triggerAlert(data.error || 'Order creation failed.', 'error');
        return { success: false, error: data.error };
      }
    } catch (e) {
      triggerAlert('Could not connect to order service.', 'error');
      return { success: false, error: 'Network error' };
    }
  };

  return (
    <AppContext.Provider value={{
      token,
      user,
      cart,
      alert,
      loginUser,
      logoutUser,
      refreshCart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      checkoutCart,
      triggerAlert,
      searchQuery,
      setSearchQuery,
      selectedCategory,
      setSelectedCategory
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
