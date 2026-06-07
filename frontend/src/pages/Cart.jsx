import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { formatVnd } from '../utils/format';
import { getListResults } from '../utils/pagination';

const Cart = ({ setTab }) => {
  const { cart, updateCartQty, removeFromCart } = useApp();
  const [productMap, setProductMap] = useState({});

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products/?all=true');
      if (response.status === 200) {
        const data = getListResults(await response.json());
        setProductMap(Object.fromEntries(data.map(product => [product.id, product])));
      }
    } catch (e) {
      setProductMap({});
    }
  };

  const handleQtyChange = (itemId, currentQty, amount) => {
    const newQty = currentQty + amount;
    if (newQty < 1) {
      removeFromCart(itemId);
    } else {
      updateCartQty(itemId, newQty);
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container animate-fade-in" style={{ padding: '60px 0', textAlign: 'center' }}>
        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto', padding: '48px 24px' }}>
          <div style={{ 
            background: 'var(--accent-gradient)', 
            width: '64px', 
            height: '64px', 
            borderRadius: '50%', 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            marginBottom: '20px',
            boxShadow: '0 8px 16px rgba(124, 58, 237, 0.2)'
          }}>
            <ShoppingBag size={28} style={{ color: '#fff' }} />
          </div>
          <h2 style={{ fontSize: '28px', marginBottom: '12px' }}>Your Cart is Empty</h2>
          <p className="text-secondary" style={{ fontSize: '15px', marginBottom: '28px', maxWidth: '400px', margin: '0 auto 28px auto' }}>
            Looks like you haven't added anything to your cart yet. Explore our catalog to find products.
          </p>
          <button className="btn btn-primary" onClick={() => setTab('shop')}>
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      <h2 style={{ fontSize: '32px', marginBottom: '24px', textAlign: 'left' }}>
        Shopping <span className="text-gradient">Cart</span>
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '32px' }}>
        
        {/* Cart Items List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {cart.items.map((item) => {
            const product = productMap[item.product_id];
            return (
            <div
              key={item.id}
              className="glass-card"
              style={{ padding: '20px', display: 'flex', gap: '20px', alignItems: 'center' }}
            >
              {/* Product preview */}
              <div style={{ 
                background: '#f9f9f9',
                borderRadius: 'var(--radius-md)',
                width: '90px',
                height: '90px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                fontSize: '12px',
                overflow: 'hidden',
                border: '1px solid var(--border-color)'
              }}>
                {product?.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span>Product</span>
                )}
              </div>

              {/* Item Info */}
              <div style={{ flex: 1, textAlign: 'left' }}>
                <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>{product?.name || 'Unknown product'}</h3>
                <p style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '15px' }}>
                  {formatVnd(item.price)}
                </p>
              </div>

              {/* Qty modify controls */}
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
                <button 
                  className="btn" 
                  onClick={() => handleQtyChange(item.id, item.quantity, -1)}
                  style={{ padding: '6px 12px', background: 'transparent', border: 'none' }}
                >
                  -
                </button>
                <span style={{ width: '24px', textAlign: 'center', fontWeight: 600, fontSize: '14px' }}>{item.quantity}</span>
                <button 
                  className="btn" 
                  onClick={() => handleQtyChange(item.id, item.quantity, 1)}
                  style={{ padding: '6px 12px', background: 'transparent', border: 'none' }}
                >
                  +
                </button>
              </div>

              {/* Remove button */}
              <button 
                className="btn btn-secondary" 
                onClick={() => removeFromCart(item.id)}
                style={{ padding: '10px', borderRadius: 'var(--radius-md)', borderColor: 'var(--border-color)' }}
              >
                <Trash2 size={16} style={{ color: 'var(--error)' }} />
              </button>
            </div>
          )})}
        </div>

        {/* Order Summary / Checkout Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Summary */}
          <div className="glass-card" style={{ padding: '28px' }}>
            <h3 style={{ fontSize: '20px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', textAlign: 'left' }}>
              Order Summary
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
              <div className="flex-between" style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
                <span>Subtotal ({cart.items.reduce((acc, item) => acc + item.quantity, 0)} items)</span>
                <span>{formatVnd(cart.total_amount)}</span>
              </div>
              <div className="flex-between" style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
                <span>Shipping</span>
                <span style={{ color: 'var(--success)', fontWeight: 500 }}>FREE</span>
              </div>
            </div>

            <div className="flex-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginBottom: '28px' }}>
              <span style={{ fontSize: '16px', fontWeight: 600 }}>Total amount</span>
              <span style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                {formatVnd(cart.total_amount)}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '16px' }}
              onClick={() => setTab('checkout')}
            >
              Proceed to Checkout
              <ArrowRight size={16} />
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Cart;
