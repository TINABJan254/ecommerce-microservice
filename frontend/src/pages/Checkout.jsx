import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, CheckCircle, Clipboard, MapPin, PackageCheck } from 'lucide-react';
import { formatVnd } from '../utils/format';
import { getListResults } from '../utils/pagination';

const Checkout = ({ setTab }) => {
  const { cart, checkoutCart, triggerAlert } = useApp();
  const [shippingAddress, setShippingAddress] = useState('');
  const [note, setNote] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);
  const [productMap, setProductMap] = useState({});

  const totalItems = cart.items ? cart.items.reduce((acc, item) => acc + item.quantity, 0) : 0;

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

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!cart.items || cart.items.length === 0) {
      triggerAlert('Your cart is empty.', 'warning');
      setTab('cart');
      return;
    }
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
      setTab('orders');
    }
  };

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container animate-fade-in checkout-empty">
        <div className="glass-card checkout-empty-card">
          <PackageCheck size={40} style={{ color: 'var(--accent-primary)', marginBottom: '16px' }} />
          <h2>Your cart is empty</h2>
          <p className="text-secondary">Add products before starting checkout.</p>
          <button className="btn btn-primary" onClick={() => setTab('shop')}>Continue Shopping</button>
        </div>
      </div>
    );
  }

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      <button className="btn btn-secondary" onClick={() => setTab('cart')} style={{ marginBottom: '20px' }}>
        <ArrowLeft size={16} />
        Back to Cart
      </button>

      <div className="checkout-layout">
        <section className="glass-card checkout-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <MapPin size={22} style={{ color: 'var(--accent-primary)' }} />
            <div>
              <h2 style={{ fontSize: '26px' }}>Checkout</h2>
              <p className="text-secondary" style={{ margin: '4px 0 0 0', fontSize: '14px' }}>
                Confirm delivery details before placing the order.
              </p>
            </div>
          </div>

          <form onSubmit={handleCheckout}>
            <div className="form-group">
              <label className="form-label">Shipping Address</label>
              <textarea
                className="form-control"
                rows="4"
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
                Order Notes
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
              {checkingOut ? 'Placing Order...' : 'Place Order'}
              <CheckCircle size={16} />
            </button>
          </form>
        </section>

        <aside className="glass-card checkout-summary">
          <h3 style={{ fontSize: '20px', marginBottom: '18px' }}>Order Summary</h3>
          <div className="checkout-items">
            {cart.items.map((item) => (
              <div key={item.id} className="checkout-item">
                <div>
                  <div style={{ fontWeight: 650 }}>{productMap[item.product_id]?.name || 'Unknown product'}</div>
                  <div className="text-muted" style={{ fontSize: '13px' }}>Qty {item.quantity}</div>
                </div>
                <strong>{formatVnd(item.quantity * parseFloat(item.price))}</strong>
              </div>
            ))}
          </div>

          <div className="checkout-total-row">
            <span>Subtotal ({totalItems} items)</span>
            <strong>{formatVnd(cart.total_amount)}</strong>
          </div>
          <div className="checkout-total-row">
            <span>Shipping</span>
            <strong style={{ color: 'var(--success)' }}>FREE</strong>
          </div>
          <div className="checkout-grand-total">
            <span>Total</span>
            <strong>{formatVnd(cart.total_amount)}</strong>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Checkout;
