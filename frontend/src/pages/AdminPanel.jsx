import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Users, Tag, Package, ShoppingCart, MessageSquare, CreditCard, Plus, Trash2, Edit, Check, X, ShieldAlert, Truck, RefreshCw } from 'lucide-react';

const AdminPanel = () => {
  const { token, triggerAlert } = useApp();
  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(false);

  // Tab Data Lists
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentSearch, setPaymentSearch] = useState('');

  // Editing / Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // User CRUD states
  const [userUsername, setUserUsername] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [userFullName, setUserFullName] = useState('');
  const [userAddress, setUserAddress] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState('CUSTOMER');

  // Category CRUD states
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Product CRUD states
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodDesc, setProdDesc] = useState('');

  // Shipment states
  const [shipOrderId, setShipOrderId] = useState('');
  const [shipCarrier, setShipCarrier] = useState('');
  const [shipMethod, setShipMethod] = useState('');
  const [shipStatus, setShipStatus] = useState('PENDING');

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  const fetchTabData = () => {
    setShowAddForm(false);
    switch (activeTab) {
      case 'users':
        fetchUsers();
        break;
      case 'categories':
        fetchCategories();
        break;
      case 'products':
        fetchProducts();
        fetchCategories(); // Needed for dropdown
        break;
      case 'orders-shipping':
        fetchOrders();
        fetchShipments();
        break;
      case 'reviews':
        fetchReviews();
        break;
      case 'payments':
        fetchPayments();
        break;
      default:
        break;
    }
  };

  // --- API Fetch Hooks ---
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/users/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        setUsers(await response.json());
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/categories/');
      if (response.status === 200) {
        setCategories(await response.json());
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/products/');
      if (response.status === 200) {
        setProducts(await response.json());
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/orders/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        setOrders(await response.json());
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchShipments = async () => {
    try {
      const response = await fetch('/api/shipments/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        setShipments(await response.json());
      }
    } catch (e) { console.error(e); }
  };

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/reviews/', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        setReviews(await response.json());
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchPayments = async (searchQuery = '') => {
    setLoading(true);
    try {
      let url = '/api/payments/';
      if (searchQuery) {
        url += `?search=${encodeURIComponent(searchQuery)}`;
      }
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        setPayments(await response.json());
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  // --- CRUD Submission Handlers ---

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/users/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          username: userUsername,
          email: userEmail,
          phone_number: userPhone,
          full_name: userFullName,
          address: userAddress,
          password: userPassword,
          role: userRole
        })
      });
      const data = await response.json();
      if (response.status === 201) {
        triggerAlert('User created successfully!', 'success');
        setUserUsername('');
        setUserEmail('');
        setUserPhone('');
        setUserFullName('');
        setUserAddress('');
        setUserPassword('');
        setShowAddForm(false);
        fetchUsers();
      } else {
        triggerAlert(data.error || 'Failed to create user.', 'error');
      }
    } catch (e) { triggerAlert('Error connecting to user service.', 'error'); }
    setSubmitting(false);
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      const response = await fetch(`/api/admin/users/${userId}/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 204) {
        triggerAlert('User deleted.', 'info');
        fetchUsers();
      } else {
        triggerAlert('Failed to delete user.', 'error');
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch('/api/categories/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: catName, description: catDesc })
      });
      const data = await response.json();
      if (response.status === 201) {
        triggerAlert('Category created!', 'success');
        setCatName('');
        setCatDesc('');
        setShowAddForm(false);
        fetchCategories();
      } else {
        triggerAlert(data.error || 'Failed.', 'error');
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
    setSubmitting(false);
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      const response = await fetch(`/api/categories/${catId}/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 204) {
        triggerAlert('Category deleted.', 'info');
        fetchCategories();
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch('/api/products/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: prodName,
          brand: prodBrand,
          price: parseFloat(prodPrice),
          sku: prodSku,
          category_id: parseInt(prodCategory),
          image_url: prodImage || null,
          description: prodDesc
        })
      });
      if (response.status === 201) {
        triggerAlert('Product created!', 'success');
        setProdName('');
        setProdBrand('');
        setProdPrice('');
        setProdSku('');
        setProdImage('');
        setProdDesc('');
        setShowAddForm(false);
        fetchProducts();
      } else {
        const data = await response.json();
        triggerAlert(data.error || 'Failed.', 'error');
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
    setSubmitting(false);
  };

  const handleDeleteProduct = async (prodId) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      const response = await fetch(`/api/products/${prodId}/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 204) {
        triggerAlert('Product deleted.', 'info');
        fetchProducts();
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review comment?')) return;
    try {
      const response = await fetch(`/api/reviews/${reviewId}/`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 204) {
        triggerAlert('Comment deleted.', 'info');
        fetchReviews();
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.status === 200) {
        triggerAlert(`Order status updated to ${newStatus}`, 'success');
        fetchOrders();
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch('/api/shipments/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          order_id: parseInt(shipOrderId),
          carrier: shipCarrier,
          shipping_method: shipMethod,
          status: shipStatus,
          estimate_delivery: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString() // default +5 days
        })
      });
      if (response.status === 201) {
        triggerAlert('Shipment record created!', 'success');
        setShipOrderId('');
        setShipCarrier('');
        setShipMethod('');
        setShowAddForm(false);
        fetchOrders();
        fetchShipments();
      } else {
        const data = await response.json();
        triggerAlert(data.error || 'Failed.', 'error');
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
    setSubmitting(false);
  };

  const handleUpdateShipmentStatus = async (shipmentId, newStatus) => {
    try {
      const response = await fetch(`/api/shipments/${shipmentId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.status === 200) {
        triggerAlert(`Shipment status updated to ${newStatus}`, 'success');
        fetchOrders(); // Status gets synced down to order PAID -> SHIPPED automatically
        fetchShipments();
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handlePaymentSearchSubmit = (e) => {
    e.preventDefault();
    fetchPayments(paymentSearch);
  };

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '32px', margin: 0 }}>
          Admin <span className="text-gradient">Control Dashboard</span>
        </h2>
        <button className="btn btn-secondary" onClick={fetchTabData} style={{ padding: '8px 12px' }}>
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '32px' }}>
        
        {/* Navigation Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[
            { id: 'users', label: 'Users CRUD', icon: <Users size={16} /> },
            { id: 'categories', label: 'Categories CRUD', icon: <Tag size={16} /> },
            { id: 'products', label: 'Products CRUD', icon: <Package size={16} /> },
            { id: 'orders-shipping', label: 'Orders & Shipping', icon: <ShoppingCart size={16} /> },
            { id: 'reviews', label: 'Reviews logs', icon: <MessageSquare size={16} /> },
            { id: 'payments', label: 'Payment logs', icon: <CreditCard size={16} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="btn"
              style={{
                justifyContent: 'flex-start',
                background: activeTab === tab.id ? 'var(--accent-primary)' : 'transparent',
                color: activeTab === tab.id ? '#fff' : 'var(--text-secondary)',
                border: activeTab === tab.id ? 'none' : '1px solid transparent',
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Pane */}
        <div>
          
          {/* ================= USERS TAB ================= */}
          {activeTab === 'users' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px' }}>User Management</h3>
                <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
                  <Plus size={16} />
                  {showAddForm ? 'View List' : 'Create User'}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleCreateUser} className="glass-card" style={{ padding: '28px', maxWidth: '540px' }}>
                  <h4 style={{ marginBottom: '20px' }}>Create User Account</h4>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Username</label>
                      <input type="text" className="form-control" value={userUsername} onChange={e=>setUserUsername(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input type="text" className="form-control" value={userFullName} onChange={e=>setUserFullName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Email</label>
                      <input type="email" className="form-control" value={userEmail} onChange={e=>setUserEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number</label>
                      <input type="text" className="form-control" value={userPhone} onChange={e=>setUserPhone(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address</label>
                    <input type="text" className="form-control" value={userAddress} onChange={e=>setUserAddress(e.target.value)} required />
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Password</label>
                      <input type="password" className="form-control" value={userPassword} onChange={e=>setUserPassword(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role</label>
                      <select className="form-control" value={userRole} onChange={e=>setUserRole(e.target.value)} style={{ padding: '11px 16px' }}>
                        <option value="CUSTOMER">Customer</option>
                        <option value="STAFF">Staff</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Creating...' : 'Create User'}
                  </button>
                </form>
              ) : (
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Username</th>
                        <th>Name</th>
                        <th>Role</th>
                        <th>Email</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => (
                        <tr key={u.id}>
                          <td>#{u.id}</td>
                          <td style={{ fontWeight: 600 }}>{u.username}</td>
                          <td>{u.full_name}</td>
                          <td>
                            <span style={{ 
                              fontSize: '11px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px',
                              color: u.role === 'ADMIN' ? 'var(--error)' : u.role === 'STAFF' ? 'var(--warning)' : 'var(--success)',
                              background: u.role === 'ADMIN' ? 'var(--error-bg)' : u.role === 'STAFF' ? 'var(--warning-bg)' : 'var(--success-bg)'
                            }}>
                              {u.role}
                            </span>
                          </td>
                          <td>{u.email}</td>
                          <td>
                            <button className="btn btn-secondary" onClick={() => handleDeleteUser(u.id)} style={{ padding: '6px' }}>
                              <Trash2 size={14} style={{ color: 'var(--error)' }} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= CATEGORIES TAB ================= */}
          {activeTab === 'categories' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px' }}>Category Management</h3>
                <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
                  <Plus size={16} />
                  {showAddForm ? 'View List' : 'Create Category'}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleCreateCategory} className="glass-card" style={{ padding: '28px', maxWidth: '440px' }}>
                  <h4 style={{ marginBottom: '20px' }}>Create Category</h4>
                  <div className="form-group">
                    <label className="form-label">Category Name *</label>
                    <input type="text" className="form-control" placeholder="E.g. Electronics" value={catName} onChange={e=>setCatName(e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ marginBottom: '24px' }}>
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows="2" placeholder="Brief category summary..." value={catDesc} onChange={e=>setCatDesc(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>Submit</button>
                </form>
              ) : (
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Slug</th>
                        <th>Description</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map(c => (
                        <tr key={c.id}>
                          <td>#{c.id}</td>
                          <td style={{ fontWeight: 600 }}>{c.name}</td>
                          <td>{c.slug}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{c.description || '—'}</td>
                          <td>
                            <button className="btn btn-secondary" onClick={() => handleDeleteCategory(c.id)} style={{ padding: '6px' }}>
                              <Trash2 size={14} style={{ color: 'var(--error)' }} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= PRODUCTS TAB ================= */}
          {activeTab === 'products' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px' }}>Product Management</h3>
                <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
                  <Plus size={16} />
                  {showAddForm ? 'View List' : 'Create Product'}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleCreateProduct} className="glass-card" style={{ padding: '28px', maxWidth: '640px' }}>
                  <h4 style={{ marginBottom: '20px' }}>Create Catalog Product</h4>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Name</label>
                      <input type="text" className="form-control" value={prodName} onChange={e=>setProdName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Brand</label>
                      <input type="text" className="form-control" value={prodBrand} onChange={e=>setProdBrand(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Price ($)</label>
                      <input type="number" step="0.01" className="form-control" value={prodPrice} onChange={e=>setProdPrice(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">SKU</label>
                      <input type="text" className="form-control" value={prodSku} onChange={e=>setProdSku(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select className="form-control" value={prodCategory} onChange={e=>setProdCategory(e.target.value)} required style={{ padding: '11px 16px' }}>
                        <option value="">Select Category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Image URL</label>
                      <input type="text" className="form-control" value={prodImage} onChange={e=>setProdImage(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: '24px' }}>
                    <label className="form-label">Description</label>
                    <textarea className="form-control" rows="3" value={prodDesc} onChange={e=>setProdDesc(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>Submit</button>
                </form>
              ) : (
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Brand</th>
                        <th>Name</th>
                        <th>Price</th>
                        <th>SKU</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(p => (
                        <tr key={p.id}>
                          <td>#{p.id}</td>
                          <td style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{p.brand}</td>
                          <td style={{ fontWeight: 600 }}>{p.name}</td>
                          <td>${parseFloat(p.price).toFixed(2)}</td>
                          <td>{p.sku}</td>
                          <td>
                            <button className="btn btn-secondary" onClick={() => handleDeleteProduct(p.id)} style={{ padding: '6px' }}>
                              <Trash2 size={14} style={{ color: 'var(--error)' }} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ================= ORDERS & SHIPPING TAB ================= */}
          {activeTab === 'orders-shipping' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {/* Orders List */}
              <div>
                <h3 style={{ fontSize: '20px', marginBottom: '16px' }}>Order Processing</h3>
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer ID</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Change Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(o => (
                        <tr key={o.id}>
                          <td style={{ fontWeight: 600 }}>#{o.id}</td>
                          <td>User #{o.user_id}</td>
                          <td style={{ fontWeight: 600 }}>${parseFloat(o.total_amount).toFixed(2)}</td>
                          <td>
                            {o.status === 'PENDING' && <span className="badge badge-pending">Pending</span>}
                            {o.status === 'PAID' && <span className="badge badge-paid">Paid</span>}
                            {o.status === 'SHIPPED' && <span className="badge badge-shipped">Shipped</span>}
                            {o.status === 'CANCELED' && <span className="badge badge-canceled">Canceled</span>}
                          </td>
                          <td>
                            <select 
                              className="form-control" 
                              value={o.status}
                              onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                              style={{ padding: '6px 12px', fontSize: '13px', width: '130px' }}
                            >
                              <option value="PENDING">Pending</option>
                              <option value="PAID">Paid</option>
                              <option value="SHIPPED">Shipped</option>
                              <option value="CANCELED">Canceled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Shipments List */}
              <div>
                <div className="flex-between" style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '20px' }}>Shipping Log Dispatch</h3>
                  <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)} style={{ padding: '6px 12px', fontSize: '13px' }}>
                    <Plus size={14} />
                    {showAddForm ? 'View List' : 'Dispatch Shipment'}
                  </button>
                </div>

                {showAddForm ? (
                  <form onSubmit={handleCreateShipment} className="glass-card" style={{ padding: '24px', maxWidth: '480px' }}>
                    <h4 style={{ marginBottom: '16px' }}>Dispatch Shipment Details</h4>
                    <div className="form-group">
                      <label className="form-label">Order ID *</label>
                      <input type="number" className="form-control" placeholder="E.g. 5" value={shipOrderId} onChange={e=>setShipOrderId(e.target.value)} required />
                    </div>
                    <div className="grid-cols-2">
                      <div className="form-group">
                        <label className="form-label">Carrier *</label>
                        <input type="text" className="form-control" placeholder="FedEx / DHL" value={shipCarrier} onChange={e=>setShipCarrier(e.target.value)} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Shipping Method *</label>
                        <input type="text" className="form-control" placeholder="Standard / Express" value={shipMethod} onChange={e=>setShipMethod(e.target.value)} required />
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: '20px' }}>
                      <label className="form-label">Initial Status</label>
                      <select className="form-control" value={shipStatus} onChange={e=>setShipStatus(e.target.value)} style={{ padding: '11px 16px' }}>
                        <option value="PENDING">PENDING</option>
                        <option value="SHIPPED">SHIPPED</option>
                        <option value="DELIVERED">DELIVERED</option>
                        <option value="FAILED">FAILED</option>
                      </select>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>Dispatch</button>
                  </form>
                ) : (
                  <div className="custom-table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Ship ID</th>
                          <th>Order ID</th>
                          <th>Carrier</th>
                          <th>Method</th>
                          <th>Status</th>
                          <th>Change Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shipments.map(s => (
                          <tr key={s.id}>
                            <td>#{s.id}</td>
                            <td style={{ fontWeight: 600 }}>Order #{s.order_id}</td>
                            <td>{s.carrier}</td>
                            <td>{s.shipping_method}</td>
                            <td>
                              {s.status === 'PENDING' && <span className="badge badge-pending">Preparing</span>}
                              {s.status === 'SHIPPED' && <span className="badge badge-shipped">Shipped</span>}
                              {s.status === 'DELIVERED' && <span className="badge badge-completed">Delivered</span>}
                              {s.status === 'FAILED' && <span className="badge badge-canceled">Failed</span>}
                            </td>
                            <td>
                              <select 
                                className="form-control" 
                                value={s.status}
                                onChange={(e) => handleUpdateShipmentStatus(s.id, e.target.value)}
                                style={{ padding: '6px 12px', fontSize: '13px', width: '130px' }}
                              >
                                <option value="PENDING">Preparing</option>
                                <option value="SHIPPED">Shipped</option>
                                <option value="DELIVERED">Delivered</option>
                                <option value="FAILED">Failed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= REVIEWS TAB ================= */}
          {activeTab === 'reviews' && (
            <div>
              <h3 style={{ fontSize: '20px', marginBottom: '20px' }}>Review Logs</h3>
              <div className="custom-table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Product</th>
                      <th>User</th>
                      <th>Rating</th>
                      <th>Content</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.map(r => (
                      <tr key={r.id}>
                        <td>#{r.id}</td>
                        <td style={{ fontWeight: 600 }}>Prod #{r.product_id}</td>
                        <td>User #{r.user_id}</td>
                        <td style={{ color: '#fbbf24', fontWeight: 600 }}>{r.rating} ★</td>
                        <td style={{ color: 'var(--text-secondary)', maxWidth: '300px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                          {r.content}
                        </td>
                        <td>
                          <button className="btn btn-secondary" onClick={() => handleDeleteReview(r.id)} style={{ padding: '6px' }}>
                            <Trash2 size={14} style={{ color: 'var(--error)' }} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= PAYMENTS TAB ================= */}
          {activeTab === 'payments' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px' }}>Payment Audit Logs</h3>
                
                {/* Search */}
                <form onSubmit={handlePaymentSearchSubmit} style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Search Transaction ID..." 
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    style={{ padding: '6px 12px', fontSize: '13px', width: '200px' }}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '13px' }}>
                    Search
                  </button>
                </form>
              </div>

              <div className="custom-table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Order ID</th>
                      <th>Method</th>
                      <th>Transaction ID</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map(p => (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td style={{ fontWeight: 600 }}>Order #{p.order_id}</td>
                        <td>{p.payment_method}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: '13px', color: 'var(--text-secondary)' }}>
                          {p.transaction_id}
                        </td>
                        <td style={{ fontWeight: 600 }}>${parseFloat(p.amount).toFixed(2)}</td>
                        <td>
                          <span style={{ 
                            fontSize: '11px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px',
                            color: 'var(--success)', background: 'var(--success-bg)'
                          }}>
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default AdminPanel;
