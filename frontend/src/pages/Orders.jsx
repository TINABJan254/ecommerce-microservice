import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { CreditCard, Truck, RefreshCw, X, AlertCircle, ShoppingBag, Eye } from 'lucide-react';
import { formatVnd } from '../utils/format';
import Pagination from '../components/Pagination';
import { buildPagedUrl, emptyPagination, getListResults, getPaginationMeta } from '../utils/pagination';

const Orders = () => {
  const { token, triggerAlert } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [productMap, setProductMap] = useState({});
  const [orderPagination, setOrderPagination] = useState(emptyPagination());

  // Selected Order details modal (items display)
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Tracking Modal State
  const [trackingShipment, setTrackingShipment] = useState(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Payment State
  const [payingOrderId, setPayingOrderId] = useState(null);

  useEffect(() => {
    fetchOrders(1);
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

  const fetchOrders = async (page = orderPagination.page || 1) => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetch(buildPagedUrl('/api/orders/', page), {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.status === 200) {
        const data = await response.json();
        setOrders(getListResults(data));
        setOrderPagination(getPaginationMeta(data, page));
      }
    } catch (e) {
      console.error('Failed to fetch orders', e);
    } finally {
      setLoading(false);
    }
  };

  const handlePayOrder = async (orderId, amount) => {
    if (!token) return;
    setPayingOrderId(orderId);
    try {
      // Create payment transaction
      const response = await fetch('/api/payments/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          order_id: orderId,
          payment_method: 'CARD',
          amount: amount
        })
      });

      const data = await response.json();
      if (response.status === 201) {
        triggerAlert('Payment completed successfully!', 'success');
        fetchOrders(orderPagination.page); // Refresh order status (order-service will be patched to PAID by payment-service)
      } else {
        triggerAlert(data.error || 'Payment failed.', 'error');
      }
    } catch (e) {
      triggerAlert('Failed to connect to payment service.', 'error');
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleTrackShipment = async (orderId) => {
    if (!token) return;
    setTrackingLoading(true);
    try {
      const response = await fetch(`/api/shipments/order/${orderId}/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        const data = await response.json();
        setTrackingShipment(data);
      } else {
        triggerAlert('Shipment tracking details not available yet for this order.', 'info');
      }
    } catch (e) {
      triggerAlert('Failed to connect to shipping service.', 'error');
    } finally {
      setTrackingLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return <span className="badge badge-pending">Pending</span>;
      case 'PAID':
        return <span className="badge badge-paid">Paid</span>;
      case 'COMPLETED':
        return <span className="badge badge-completed">Completed</span>;
      case 'CANCELED':
        return <span className="badge badge-canceled">Canceled</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  const getShipmentBadge = (status) => {
    switch (status) {
      case 'PREPARING':
        return <span className="badge badge-pending">Preparing Shipment</span>;
      case 'SHIPPING':
        return <span className="badge badge-shipped">Shipping</span>;
      case 'DELIVERED':
        return <span className="badge badge-completed">Delivered</span>;
      case 'FAILED':
        return <span className="badge badge-canceled">Delivery Failed</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '32px', margin: 0 }}>
          Order <span className="text-gradient">History</span>
        </h2>
        <button className="btn btn-secondary" onClick={() => fetchOrders(orderPagination.page)} style={{ padding: '8px 12px' }} title="Refresh orders">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
          <RefreshCw className="animate-spin" size={32} style={{ margin: '0 auto 16px auto', animation: 'spin 1.5s linear infinite' }} />
          <p>Fetching purchase records...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="glass-card" style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <ShoppingBag size={48} style={{ margin: '0 auto 16px auto', color: 'var(--text-muted)' }} />
          <p style={{ fontSize: '16px' }}>You haven't placed any orders yet.</p>
        </div>
      ) : (
        <>
          <div className="custom-table-container">
            <table className="custom-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Date Placed</th>
                <th>Items Count</th>
                <th>Total Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const totalItems = order.items ? order.items.reduce((acc, it) => acc + it.quantity, 0) : 0;
                
                return (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 600 }}>#{order.id}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {new Date(order.created_at).toLocaleString()}
                    </td>
                    <td>{totalItems} items</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {formatVnd(order.total_amount)}
                    </td>
                    <td>{getStatusBadge(order.status)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {/* View Details */}
                        <button 
                          className="btn btn-secondary" 
                          onClick={() => setSelectedOrder(order)}
                          style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                          <Eye size={14} />
                          Details
                        </button>

                        {/* Pay Now Button */}
                        {order.status === 'PENDING' && (
                          <button 
                            className="btn btn-primary" 
                            onClick={() => handlePayOrder(order.id, order.total_amount)}
                            disabled={payingOrderId === order.id}
                            style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}
                          >
                            <CreditCard size={14} />
                            {payingOrderId === order.id ? 'Paying...' : 'Pay Now'}
                          </button>
                        )}

                        {/* Track Shipping Button */}
                        {['PAID', 'COMPLETED'].includes(order.status) && (
                          <button 
                            className="btn btn-secondary" 
                            onClick={() => handleTrackShipment(order.id)}
                            disabled={trackingLoading}
                            style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px', borderColor: 'rgba(6, 182, 212, 0.3)' }}
                          >
                            <Truck size={14} style={{ color: 'var(--info)' }} />
                            Track
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            </table>
          </div>
          <Pagination pagination={orderPagination} onPageChange={fetchOrders} />
        </>
      )}

      {/* --- View Items Modal --- */}
      {selectedOrder && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 5000,
          background: 'rgba(17, 24, 39, 0.35)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '600px',
            position: 'relative',
            padding: '36px',
            textAlign: 'left',
            background: '#ffffff'
          }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setSelectedOrder(null)}
              style={{ position: 'absolute', right: '24px', top: '24px', padding: '8px' }}
            >
              <X size={16} />
            </button>

            <h3 style={{ fontSize: '22px', marginBottom: '20px' }}>Order Details #{selectedOrder.id}</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px', padding: '16px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)' }}>
              <div><strong style={{ color: 'var(--text-secondary)' }}>Status:</strong> {getStatusBadge(selectedOrder.status)}</div>
              <div><strong style={{ color: 'var(--text-secondary)' }}>Shipping Address:</strong> {selectedOrder.shipping_address}</div>
              {selectedOrder.note && <div><strong style={{ color: 'var(--text-secondary)' }}>Note:</strong> {selectedOrder.note}</div>}
              <div><strong style={{ color: 'var(--text-secondary)' }}>Date:</strong> {new Date(selectedOrder.created_at).toLocaleString()}</div>
            </div>

            <h4 style={{ fontSize: '16px', marginBottom: '12px', color: 'var(--text-secondary)' }}>Ordered Items</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '240px', overflowY: 'auto', marginBottom: '24px' }}>
              {selectedOrder.items && selectedOrder.items.map((item) => (
                <div key={item.id} className="flex-between" style={{ padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{productMap[item.product_id]?.name || 'Unknown product'}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Qty: {item.quantity} x {formatVnd(item.price)}</div>
                  </div>
                  <div style={{ fontWeight: 700 }}>
                    {formatVnd(item.quantity * parseFloat(item.price))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <span style={{ fontWeight: 600 }}>Total amount:</span>
              <span style={{ fontSize: '20px', fontWeight: 700, color: 'var(--accent-primary)' }}>
                {formatVnd(selectedOrder.total_amount)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* --- Shipment Tracking Modal --- */}
      {trackingShipment && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 5000,
          background: 'rgba(17, 24, 39, 0.35)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '500px',
            position: 'relative',
            padding: '36px',
            textAlign: 'left',
            background: '#ffffff'
          }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setTrackingShipment(null)}
              style={{ position: 'absolute', right: '24px', top: '24px', padding: '8px' }}
            >
              <X size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
              <Truck size={24} style={{ color: 'var(--info)' }} />
              <h3 style={{ fontSize: '22px', margin: 0 }}>Shipping Tracking</h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="flex-between">
                <span className="text-secondary">Shipment ID</span>
                <span style={{ fontWeight: 600 }}>#{trackingShipment.id}</span>
              </div>
              <div className="flex-between">
                <span className="text-secondary">Order ID</span>
                <span style={{ fontWeight: 600 }}>#{trackingShipment.order_id}</span>
              </div>
              <div className="flex-between">
                <span className="text-secondary">Carrier</span>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{trackingShipment.carrier}</span>
              </div>
              <div className="flex-between">
                <span className="text-secondary">Shipping Method</span>
                <span style={{ fontWeight: 600 }}>{trackingShipment.shipping_method}</span>
              </div>
              <div className="flex-between">
                <span className="text-secondary">Status</span>
                <span>{getShipmentBadge(trackingShipment.status)}</span>
              </div>
              <div className="flex-between" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <span className="text-secondary">Estimated Delivery</span>
                <span style={{ fontWeight: 600, color: 'var(--info)' }}>
                  {trackingShipment.estimate_delivery 
                    ? new Date(trackingShipment.estimate_delivery).toLocaleDateString()
                    : 'Awaiting scheduling'}
                </span>
              </div>
            </div>

            <div style={{ marginTop: '28px', padding: '16px', background: 'rgba(6, 182, 212, 0.05)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(6, 182, 212, 0.1)', display: 'flex', gap: '12px' }}>
              <AlertCircle size={20} style={{ color: 'var(--info)', flexShrink: 0 }} />
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                This is a stateless delivery log retrieved from shipping-service. For delivery changes, contact customer service.
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Orders;
