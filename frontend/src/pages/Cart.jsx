import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Trash2, ShoppingBag, ArrowRight, MapPin, Clipboard } from 'lucide-react';

const Cart = ({ setTab }) => {
  const { cart, updateCartQty, removeFromCart, checkoutCart, triggerAlert } = useApp();
  const [shippingAddress, setShippingAddress] = useState('');
  const [note, setNote] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  const handleQtyChange = (itemId, currentQty, amount) => {
    const newQty = currentQty + amount;
    if (newQty < 1) {
      removeFromCart(itemId);
    } else {
      updateCartQty(itemId, newQty);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      triggerAlert('Please enter a shipping address.', 'warning');
      return;
    }

    setCheckingOut(true);
    const result = await checkoutCart(shippingAddress, note);
    setCheckingOut(false);

    if (result.success) {
      setShippingAddress('');
      setNote('');
      setTab('orders'); // Redirect to orders to see status and track shipping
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
          {cart.items.map((item) => (
            <div 
              key={item.id} 
              className="glass-card" 
              style={{ padding: '20px', display: 'flex', gap: '20px', alignItems: 'center' }}
            >
              {/* Product preview */}
              <div style={{ 
                background: 'linear-gradient(135deg, #27272a 0%, #18181b 100%)',
                borderRadius: 'var(--radius-md)',
                width: '90px',
                height: '90px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                fontSize: '12px'
              }}>
                <span>Product</span>
              </div>

              {/* Item Info */}
              <div style={{ flex: 1, textAlign: 'left' }}>
                <h3 style={{ fontSize: '18px', marginBottom: '4px' }}>Product ID: {item.product_id}</h3>
                <p style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '15px' }}>
                  ${parseFloat(item.price).toFixed(2)}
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
          ))}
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
                <span>${parseFloat(cart.total_amount).toFixed(2)}</span>
              </div>
              <div className="flex-between" style={{ fontSize: '15px', color: 'var(--text-secondary)' }}>
                <span>Shipping</span>
                <span style={{ color: 'var(--success)', fontWeight: 500 }}>FREE</span>
              </div>
            </div>

            <div className="flex-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginBottom: '28px' }}>
              <span style={{ fontSize: '16px', fontWeight: 600 }}>Total amount</span>
              <span style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)' }}>
                ${parseFloat(cart.total_amount).toFixed(2)}
              </span>
            </div>

            {/* Checkout Form */}
            <form onSubmit={handleCheckout}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={14} />
                  Shipping Address
                </label>
                <textarea 
                  className="form-control" 
                  rows="3" 
                  placeholder="Enter delivery address..." 
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  disabled={checkingOut}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '28px' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clipboard size={14} />
                  Order Notes (Optional)
                </label>
                <input 
                  type="text"
                  className="form-control" 
                  placeholder="E.g. Deliver during office hours" 
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  disabled={checkingOut}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '14px', fontSize: '16px' }}
                disabled={checkingOut}
              >
                {checkingOut ? 'Placing Order...' : 'Proceed to Checkout'}
                <ArrowRight size={16} />
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
};

export default Cart;
