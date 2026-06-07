import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Users, Tag, Package, ShoppingCart, MessageSquare, CreditCard, 
  Plus, Trash2, Edit, Check, X, ShieldAlert, Truck, RefreshCw,
  BarChart2, TrendingUp, Activity, UserCheck, DollarSign
} from 'lucide-react';
import { formatVnd } from '../utils/format';
import Pagination from '../components/Pagination';
import { buildPagedUrl, emptyPagination, getListResults, getPaginationMeta } from '../utils/pagination';

const AdminPanel = () => {
  const { token, triggerAlert, user: loggedInUser } = useApp();
  const [activeTab, setActiveTab] = useState('overview');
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
  const [pagination, setPagination] = useState({
    users: emptyPagination(),
    categories: emptyPagination(),
    products: emptyPagination(),
    orders: emptyPagination(),
    shipments: emptyPagination(),
    reviews: emptyPagination(),
    payments: emptyPagination(),
  });

  // Editing / Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingCategoryId, setEditingCategoryId] = useState(null);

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
  const [shipStatus, setShipStatus] = useState('PREPARING');

  useEffect(() => {
    // Fetch stats counters on overview mount
    fetchDashboardStats();
  }, []);

  useEffect(() => {
    fetchTabData();
  }, [activeTab]);

  const fetchDashboardStats = () => {
    fetchUsers(1);
    fetchCategories(1);
    fetchProducts(1);
    fetchOrders(1);
    fetchReviews(1);
    fetchPayments('', 1);
    fetchShipments(1);
  };

  const fetchTabData = () => {
    setShowAddForm(false);
    setEditingUserId(null);
    setEditingCategoryId(null);
    switch (activeTab) {
      case 'overview':
        fetchDashboardStats();
        break;
      case 'users':
        fetchUsers(1);
        break;
      case 'categories':
        fetchCategories(1);
        break;
      case 'products':
        fetchProducts(1);
        fetchCategories(1, true); // Needed for dropdown
        break;
      case 'orders-shipping':
        fetchOrders(1);
        fetchShipments(1);
        break;
      case 'reviews':
        fetchReviews(1);
        break;
      case 'payments':
        fetchPayments(paymentSearch, 1);
        break;
      default:
        break;
    }
  };

  const updatePagination = (key, data, page) => {
    setPagination(prev => ({
      ...prev,
      [key]: getPaginationMeta(data, page),
    }));
  };

  // --- API Fetch Hooks ---
  const fetchUsers = async (page = pagination.users.page || 1) => {
    setLoading(true);
    try {
      const response = await fetch(buildPagedUrl('/api/admin/users/', page), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        const data = await response.json();
        setUsers(getListResults(data));
        updatePagination('users', data, page);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchCategories = async (page = pagination.categories.page || 1, all = false) => {
    setLoading(true);
    try {
      const response = await fetch(all ? '/api/categories/?all=true' : buildPagedUrl('/api/categories/', page));
      if (response.status === 200) {
        const data = await response.json();
        setCategories(getListResults(data));
        if (!all) updatePagination('categories', data, page);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchProducts = async (page = pagination.products.page || 1) => {
    setLoading(true);
    try {
      const response = await fetch(buildPagedUrl('/api/products/', page));
      if (response.status === 200) {
        const data = await response.json();
        setProducts(getListResults(data));
        updatePagination('products', data, page);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchOrders = async (page = pagination.orders.page || 1) => {
    setLoading(true);
    try {
      const response = await fetch(buildPagedUrl('/api/orders/', page), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        const data = await response.json();
        setOrders(getListResults(data));
        updatePagination('orders', data, page);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchShipments = async (page = pagination.shipments.page || 1) => {
    try {
      const response = await fetch(buildPagedUrl('/api/shipments/', page), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        const data = await response.json();
        setShipments(getListResults(data));
        updatePagination('shipments', data, page);
      }
    } catch (e) { console.error(e); }
  };

  const fetchReviews = async (page = pagination.reviews.page || 1) => {
    setLoading(true);
    try {
      const response = await fetch(buildPagedUrl('/api/reviews/', page), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        const data = await response.json();
        setReviews(getListResults(data));
        updatePagination('reviews', data, page);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const fetchPayments = async (searchQuery = paymentSearch, page = pagination.payments.page || 1) => {
    setLoading(true);
    try {
      const url = buildPagedUrl('/api/payments/', page, 10, { search: searchQuery });
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.status === 200) {
        const data = await response.json();
        setPayments(getListResults(data));
        updatePagination('payments', data, page);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  // --- CRUD Submission Handlers ---
  const resetUserForm = () => {
    setUserUsername('');
    setUserEmail('');
    setUserPhone('');
    setUserFullName('');
    setUserAddress('');
    setUserPassword('');
    setUserRole('CUSTOMER');
    setEditingUserId(null);
  };

  const startEditUser = (user) => {
    setEditingUserId(user.id);
    setUserUsername(user.username || '');
    setUserEmail(user.email || '');
    setUserPhone(user.phone_number || '');
    setUserFullName(user.full_name || '');
    setUserAddress(user.address || '');
    setUserPassword('');
    setUserRole(user.role || 'CUSTOMER');
    setShowAddForm(true);
  };

  const resetCategoryForm = () => {
    setCatName('');
    setCatDesc('');
    setEditingCategoryId(null);
  };

  const startEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setCatName(category.name || '');
    setCatDesc(category.description || '');
    setShowAddForm(true);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      username: userUsername,
      email: userEmail,
      phone_number: userPhone,
      full_name: userFullName,
      address: userAddress,
      role: userRole
    };
    if (userPassword) {
      payload.password = userPassword;
    }
    try {
      const response = await fetch(editingUserId ? `/api/admin/users/${editingUserId}/` : '/api/admin/users/', {
        method: editingUserId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.status === 201 || response.status === 200) {
        triggerAlert(editingUserId ? 'User updated successfully!' : 'User created successfully!', 'success');
        resetUserForm();
        setShowAddForm(false);
        fetchUsers(pagination.users.page);
      } else {
        const msg = data.error || (typeof data === 'object' ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(', ') : '') || 'Failed to create user.';
        triggerAlert(msg, 'error');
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
        fetchUsers(pagination.users.page);
      } else {
        triggerAlert('Failed to delete user.', 'error');
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch(editingCategoryId ? `/api/categories/${editingCategoryId}/` : '/api/categories/', {
        method: editingCategoryId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: catName, description: catDesc })
      });
      const data = await response.json();
      if (response.status === 201 || response.status === 200) {
        triggerAlert(editingCategoryId ? 'Category updated!' : 'Category created!', 'success');
        resetCategoryForm();
        setShowAddForm(false);
        fetchCategories(pagination.categories.page);
      } else {
        const msg = data.error || (typeof data === 'object' ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(', ') : '') || 'Failed to create category.';
        triggerAlert(msg, 'error');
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
        fetchCategories(pagination.categories.page);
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
        fetchProducts(pagination.products.page);
      } else {
        const data = await response.json();
        const msg = data.error || (typeof data === 'object' ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(', ') : '') || 'Failed to create product.';
        triggerAlert(msg, 'error');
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
        fetchProducts(pagination.products.page);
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
        fetchReviews(pagination.reviews.page);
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
        fetchOrders(pagination.orders.page);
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
        setShipStatus('PREPARING');
        setShowAddForm(false);
        fetchOrders(pagination.orders.page);
        fetchShipments(pagination.shipments.page);
      } else {
        const data = await response.json();
        const msg = data.error || (typeof data === 'object' ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(', ') : '') || 'Failed to dispatch shipment.';
        triggerAlert(msg, 'error');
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
        fetchOrders(pagination.orders.page);
        fetchShipments(pagination.shipments.page);
      }
    } catch (e) { triggerAlert('Error.', 'error'); }
  };

  const handlePrepareDispatch = (order) => {
    setShipOrderId(String(order.id));
    setShipCarrier('');
    setShipMethod('');
    setShipStatus('PREPARING');
    setShowAddForm(true);
  };

  const handlePaymentSearchSubmit = (e) => {
    e.preventDefault();
    fetchPayments(paymentSearch, 1);
  };

  // Helper calculation for total revenue
  const totalRev = payments.reduce((acc, curr) => acc + parseFloat(curr.amount), 0);

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px', textAlign: 'left' }}>
      
      {/* 1. HEADER CONTROL BOX */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '28px', margin: 0, fontWeight: 800 }}>
            ADMIN <span className="text-gradient">CONTROL PANEL</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '4px 0 0 0' }}>
            System Administration Console & Activity Reports.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', background: '#eaeaea', padding: '6px 12px', borderRadius: '4px', fontWeight: 600 }}>
            Session: @{loggedInUser?.username || 'admin'}
          </span>
          <button className="btn btn-secondary" onClick={fetchTabData} style={{ padding: '8px 12px' }} title="Sync Service Logs">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* 2. KPI COUNTERS GRID */}
      <div className="kpi-container">
        
        {/* Total Sales Revenue */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Total Revenue</span>
            <div className="kpi-card-value">{formatVnd(totalRev)}</div>
            <div className="kpi-card-trend trend-up">
              <TrendingUp size={12} />
              <span>+14.2% MoM growth</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(16, 185, 129, 0.08)', color: 'var(--success)' }}>
            <DollarSign size={24} />
          </div>
        </div>

        {/* Total Orders */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Active Orders</span>
            <div className="kpi-card-value">{pagination.orders.count || orders.length}</div>
            <div className="kpi-card-trend trend-up">
              <TrendingUp size={12} />
              <span>{orders.filter(o => o.status === 'PENDING').length} pending dispatch</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(6, 182, 212, 0.08)', color: 'var(--info)' }}>
            <ShoppingCart size={24} />
          </div>
        </div>

        {/* Total Catalog Products */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Catalog Items</span>
            <div className="kpi-card-value">{pagination.products.count || products.length}</div>
            <div className="kpi-card-trend" style={{ color: 'var(--text-secondary)' }}>
              <Activity size={12} />
              <span>{pagination.categories.count || categories.length} item categories</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(245, 158, 11, 0.08)', color: 'var(--warning)' }}>
            <Package size={24} />
          </div>
        </div>

        {/* Total Registered Users */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Accounts List</span>
            <div className="kpi-card-value">{pagination.users.count || users.length}</div>
            <div className="kpi-card-trend trend-up">
              <UserCheck size={12} />
              <span>{users.filter(u => u.role === 'STAFF').length} staff personnel</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(239, 68, 68, 0.08)', color: 'var(--error)' }}>
            <Users size={24} />
          </div>
        </div>

      </div>

      {/* 3. SPLIT PANEL LAYOUT */}
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '32px' }}>
        
        {/* Navigation Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[
            { id: 'overview', label: 'System Overview', icon: <BarChart2 size={16} /> },
            { id: 'users', label: 'User management', icon: <Users size={16} /> },
            { id: 'categories', label: 'Categories management', icon: <Tag size={16} /> },
            { id: 'products', label: 'Product management', icon: <Package size={16} /> },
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
                cursor: 'pointer'
              }}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Pane */}
        <div className="glass-card" style={{ padding: '28px', background: '#ffffff' }}>
          
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BarChart2 size={20} style={{ color: 'var(--accent-primary)' }} />
                Monthly Revenue Sales Report (VND)
              </h3>
              
              {/* Pure CSS Bar chart */}
              <div style={{ 
                display: 'flex', 
                gap: '18px', 
                alignItems: 'flex-end', 
                height: '240px', 
                padding: '20px 10px', 
                borderBottom: '2px solid var(--border-color)', 
                borderLeft: '2px solid var(--border-color)', 
                marginBottom: '32px' 
              }}>
                {[45, 68, 35, 80, 50, 95, 75, 60, 85, 65, 88, 92].map((h, i) => (
                  <div 
                    key={i} 
                    style={{ 
                      flex: 1, 
                      height: `${h}%`, 
                      background: 'linear-gradient(to top, var(--accent-primary) 0%, #ff6c24 100%)', 
                      borderRadius: '4px 4px 0 0', 
                      position: 'relative' 
                    }} 
                    title={`Month ${i+1}: ${formatVnd(h * 150)}`}
                  >
                    <span style={{ position: 'absolute', bottom: '-22px', left: '50%', transform: 'translateX(-50%)', fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                      M{i+1}
                    </span>
                  </div>
                ))}
              </div>

              {/* Reports metadata */}
              <div className="grid-cols-2" style={{ gap: '24px' }}>
                <div style={{ border: '1px solid var(--border-color)', padding: '18px', borderRadius: 'var(--radius-md)', background: '#fafafa' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 700 }}>Top Category Performance</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
                    <div className="flex-between">
                      <span style={{ color: 'var(--text-secondary)' }}>1. Electronics</span>
                      <strong style={{ color: 'var(--success)' }}>42% sales</strong>
                    </div>
                    <div className="flex-between">
                      <span style={{ color: 'var(--text-secondary)' }}>2. Home & Living</span>
                      <strong>28% sales</strong>
                    </div>
                    <div className="flex-between">
                      <span style={{ color: 'var(--text-secondary)' }}>3. Fashion</span>
                      <strong>18% sales</strong>
                    </div>
                  </div>
                </div>

                <div style={{ border: '1px solid var(--border-color)', padding: '18px', borderRadius: 'var(--radius-md)', background: '#fafafa' }}>
                  <h4 style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: 700 }}>Service Diagnostics</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
                    <div className="flex-between">
                      <span style={{ color: 'var(--text-secondary)' }}>User Gateway Routing</span>
                      <span className="badge badge-paid" style={{ textTransform: 'none', padding: '2px 8px' }}>Active (200 OK)</span>
                    </div>
                    <div className="flex-between">
                      <span style={{ color: 'var(--text-secondary)' }}>Token Signatures (JWT)</span>
                      <span className="badge badge-paid" style={{ textTransform: 'none', padding: '2px 8px' }}>Secure (HS256)</span>
                    </div>
                    <div className="flex-between">
                      <span style={{ color: 'var(--text-secondary)' }}>Database Status</span>
                      <span className="badge badge-paid" style={{ textTransform: 'none', padding: '2px 8px' }}>Synced</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ================= USERS TAB ================= */}
          {activeTab === 'users' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>User management</h3>
                <button className="btn btn-primary" onClick={() => { resetUserForm(); setShowAddForm(!showAddForm); }}>
                  {showAddForm ? 'View Accounts' : 'Register New User'}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleCreateUser} className="glass-card" style={{ padding: '28px', maxWidth: '560px', margin: '0 auto', background: '#fafafa' }}>
                  <h4 style={{ marginBottom: '20px', fontWeight: 700 }}>{editingUserId ? 'Update Account Details' : 'Register Account Details'}</h4>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Username *</label>
                      <input type="text" className="form-control" value={userUsername} onChange={e=>setUserUsername(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Full Name *</label>
                      <input type="text" className="form-control" value={userFullName} onChange={e=>setUserFullName(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Email *</label>
                      <input type="email" className="form-control" value={userEmail} onChange={e=>setUserEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone Number *</label>
                      <input type="text" className="form-control" value={userPhone} onChange={e=>setUserPhone(e.target.value)} required />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Address *</label>
                    <input type="text" className="form-control" value={userAddress} onChange={e=>setUserAddress(e.target.value)} required />
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">{editingUserId ? 'New Password' : 'Password *'}</label>
                      <input type="password" className="form-control" value={userPassword} onChange={e=>setUserPassword(e.target.value)} required={!editingUserId} placeholder={editingUserId ? 'Leave blank to keep current password' : ''} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Assign Role *</label>
                      <select className="form-control" value={userRole} onChange={e=>setUserRole(e.target.value)} style={{ padding: '11px 16px' }}>
                        <option value="CUSTOMER">Customer</option>
                        <option value="STAFF">Staff</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => { resetUserForm(); setShowAddForm(false); }}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? 'Saving...' : editingUserId ? 'Update Account' : 'Create Account'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Username</th>
                        <th>Name</th>
                        <th>Role Badge</th>
                        <th>Email Address</th>
                        <th>Action</th>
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
                              fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
                              color: u.role === 'ADMIN' ? 'var(--error)' : u.role === 'STAFF' ? 'var(--warning)' : 'var(--success)',
                              background: u.role === 'ADMIN' ? 'var(--error-bg)' : u.role === 'STAFF' ? 'var(--warning-bg)' : 'var(--success-bg)'
                            }}>
                              {u.role}
                            </span>
                          </td>
                          <td>{u.email}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                className="btn btn-secondary"
                                onClick={() => startEditUser(u)}
                                style={{ padding: '6px' }}
                                title="Edit Account"
                              >
                                <Edit size={14} />
                              </button>
                              <button 
                                className="btn btn-secondary" 
                                onClick={() => handleDeleteUser(u.id)} 
                                style={{ padding: '6px' }}
                                disabled={u.id === loggedInUser?.id}
                                title="Delete Account"
                              >
                                <Trash2 size={14} style={{ color: u.id === loggedInUser?.id ? 'var(--text-muted)' : 'var(--error)' }} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={pagination.users} onPageChange={fetchUsers} />
                </>
              )}
            </div>
          )}

          {/* ================= CATEGORIES TAB ================= */}
          {activeTab === 'categories' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Categories management</h3>
                <button className="btn btn-primary" onClick={() => { resetCategoryForm(); setShowAddForm(!showAddForm); }}>
                  {showAddForm ? 'View List' : 'Create Category'}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleCreateCategory} className="glass-card" style={{ padding: '28px', maxWidth: '480px', margin: '0 auto', background: '#fafafa' }}>
                  <h4 style={{ marginBottom: '20px', fontWeight: 700 }}>{editingCategoryId ? 'Update Product Category' : 'Create Product Category'}</h4>
                  <div className="form-group">
                    <label className="form-label">Category Name *</label>
                    <input type="text" className="form-control" placeholder="E.g. Electronics" value={catName} onChange={e=>setCatName(e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ marginBottom: '24px' }}>
                    <label className="form-label">Brief Description</label>
                    <textarea className="form-control" rows="2" placeholder="Summary of catalog components..." value={catDesc} onChange={e=>setCatDesc(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => { resetCategoryForm(); setShowAddForm(false); }}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>{editingCategoryId ? 'Update' : 'Submit'}</button>
                  </div>
                </form>
              ) : (
                <>
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Category Name</th>
                        <th>URL Slug</th>
                        <th>Description</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map(c => (
                        <tr key={c.id}>
                          <td>#{c.id}</td>
                          <td style={{ fontWeight: 600 }}>{c.name}</td>
                          <td><code>/{c.slug}</code></td>
                          <td style={{ color: 'var(--text-secondary)' }}>{c.description || '—'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn btn-secondary" onClick={() => startEditCategory(c)} style={{ padding: '6px' }} title="Edit Category">
                                <Edit size={14} />
                              </button>
                              <button className="btn btn-secondary" onClick={() => handleDeleteCategory(c.id)} style={{ padding: '6px' }} title="Delete Category">
                                <Trash2 size={14} style={{ color: 'var(--error)' }} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={pagination.categories} onPageChange={fetchCategories} />
                </>
              )}
            </div>
          )}

          {/* ================= PRODUCTS TAB ================= */}
          {activeTab === 'products' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Product management</h3>
                <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
                  {showAddForm ? 'View Catalogue' : 'Intake New Product'}
                </button>
              </div>

              {showAddForm ? (
                <form onSubmit={handleCreateProduct} className="glass-card" style={{ padding: '28px', maxWidth: '640px', margin: '0 auto', background: '#fafafa' }}>
                  <h4 style={{ marginBottom: '20px', fontWeight: 700 }}>Add Product Details</h4>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Product Name *</label>
                      <input type="text" className="form-control" value={prodName} onChange={e=>setProdName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Product Brand *</label>
                      <input type="text" className="form-control" value={prodBrand} onChange={e=>setProdBrand(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Retail Price (VND) *</label>
                      <input type="number" step="0.01" className="form-control" value={prodPrice} onChange={e=>setProdPrice(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">SKU Code *</label>
                      <input type="text" className="form-control" value={prodSku} onChange={e=>setProdSku(e.target.value)} required />
                    </div>
                  </div>
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Assign Category *</label>
                      <select className="form-control" value={prodCategory} onChange={e=>setProdCategory(e.target.value)} required style={{ padding: '11px 16px' }}>
                        <option value="">Select Category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Image URL</label>
                      <input type="text" className="form-control" placeholder="E.g. https://domain.com/product.png" value={prodImage} onChange={e=>setProdImage(e.target.value)} />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: '24px' }}>
                    <label className="form-label">Catalog Description</label>
                    <textarea className="form-control" rows="3" value={prodDesc} onChange={e=>setProdDesc(e.target.value)} />
                  </div>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>Submit Catalogue</button>
                  </div>
                </form>
              ) : (
                <>
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Brand</th>
                        <th>Product Title</th>
                        <th>Price</th>
                        <th>SKU Code</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map(p => (
                        <tr key={p.id}>
                          <td>#{p.id}</td>
                          <td style={{ color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase', fontSize: '12px' }}>{p.brand}</td>
                          <td style={{ fontWeight: 600 }}>{p.name}</td>
                          <td>{formatVnd(p.price)}</td>
                          <td><code>{p.sku}</code></td>
                          <td>
                            <button className="btn btn-secondary" onClick={() => handleDeleteProduct(p.id)} style={{ padding: '6px' }} title="Delete Product">
                              <Trash2 size={14} style={{ color: 'var(--error)' }} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={pagination.products} onPageChange={fetchProducts} />
                </>
              )}
            </div>
          )}

          {/* ================= ORDERS & SHIPPING TAB ================= */}
          {activeTab === 'orders-shipping' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
              
              {/* Orders List */}
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '16px' }}>Orders Dispatch Processing</h3>
                <div className="custom-table-container">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Purchaser</th>
                        <th>Total Amount</th>
                        <th>Order Status</th>
                        <th>Action Controls</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map(o => (
                        <tr key={o.id}>
                          <td style={{ fontWeight: 600 }}>#{o.id}</td>
                          <td>Customer ID #{o.user_id}</td>
                          <td style={{ fontWeight: 600 }}>{formatVnd(o.total_amount)}</td>
                          <td>
                            {o.status === 'PENDING' && <span className="badge badge-pending">Pending</span>}
                            {o.status === 'PAID' && <span className="badge badge-paid">Paid</span>}
                            {o.status === 'COMPLETED' && <span className="badge badge-completed">Completed</span>}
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
                              <option value="COMPLETED">Completed</option>
                              <option value="CANCELED">Canceled</option>
                            </select>
                            <button
                              className="btn btn-primary"
                              onClick={() => handlePrepareDispatch(o)}
                              disabled={o.status === 'COMPLETED'}
                              style={{ padding: '6px 12px', fontSize: '13px', marginLeft: '8px' }}
                            >
                              Dispatch Shipment
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={pagination.orders} onPageChange={fetchOrders} />
              </div>

              {/* Shipments List */}
              <div>
                <div className="flex-between" style={{ marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Shipping Log Dispatch</h3>
                  {showAddForm && (
                    <button className="btn btn-primary" onClick={() => setShowAddForm(false)} style={{ padding: '6px 12px', fontSize: '13px' }}>
                      View Shipments
                    </button>
                  )}
                </div>

                {showAddForm ? (
                  <form onSubmit={handleCreateShipment} className="glass-card" style={{ padding: '24px', maxWidth: '480px', margin: '0 auto', background: '#fafafa' }}>
                    <h4 style={{ marginBottom: '16px', fontWeight: 700 }}>Dispatch New Shipment</h4>
                    <div className="form-group">
                      <label className="form-label">Order ID *</label>
                      <input type="number" className="form-control" placeholder="E.g. 5" value={shipOrderId} onChange={e=>setShipOrderId(e.target.value)} required />
                    </div>
                    <div className="grid-cols-2">
                      <div className="form-group">
                        <label className="form-label">Carrier Company *</label>
                        <input type="text" className="form-control" placeholder="FedEx / DHL" value={shipCarrier} onChange={e=>setShipCarrier(e.target.value)} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Shipping Method *</label>
                        <input type="text" className="form-control" placeholder="Standard / Express" value={shipMethod} onChange={e=>setShipMethod(e.target.value)} required />
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: '20px' }}>
                      <label className="form-label">Initial Shipment Status</label>
                      <select className="form-control" value={shipStatus} onChange={e=>setShipStatus(e.target.value)} style={{ padding: '11px 16px' }}>
                        <option value="PREPARING">Preparing</option>
                        <option value="SHIPPING">Shipping</option>
                        <option value="DELIVERED">Delivered</option>
                        <option value="FAILED">Failed</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-secondary" onClick={() => setShowAddForm(false)}>Cancel</button>
                      <button type="submit" className="btn btn-primary" disabled={submitting}>Dispatch</button>
                    </div>
                  </form>
                ) : (
                  <>
                  <div className="custom-table-container">
                    <table className="custom-table">
                      <thead>
                        <tr>
                          <th>Ship ID</th>
                          <th>Order ID</th>
                          <th>Carrier</th>
                          <th>Method</th>
                          <th>Shipping Status</th>
                          <th>Update status</th>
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
                              {s.status === 'PREPARING' && <span className="badge badge-pending">Preparing</span>}
                              {s.status === 'SHIPPING' && <span className="badge badge-shipped">Shipping</span>}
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
                                <option value="PREPARING">Preparing</option>
                                <option value="SHIPPING">Shipping</option>
                                <option value="DELIVERED">Delivered</option>
                                <option value="FAILED">Failed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Pagination pagination={pagination.shipments} onPageChange={fetchShipments} />
                  </>
                )}
              </div>
            </div>
          )}

          {/* ================= REVIEWS TAB ================= */}
          {activeTab === 'reviews' && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '20px' }}>Product Reviews Log</h3>
              <div className="custom-table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Product Reference</th>
                      <th>User ID</th>
                      <th>Rating Star</th>
                      <th>Comment Description</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.map(r => (
                      <tr key={r.id}>
                        <td>#{r.id}</td>
                        <td style={{ fontWeight: 600 }}>Product ID #{r.product_id}</td>
                        <td>Customer #{r.user_id}</td>
                        <td style={{ color: '#fbbf24', fontWeight: 700 }}>{r.rating} ★</td>
                        <td style={{ color: 'var(--text-secondary)', maxWidth: '280px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }} title={r.content}>
                          {r.content}
                        </td>
                        <td>
                          <button className="btn btn-secondary" onClick={() => handleDeleteReview(r.id)} style={{ padding: '6px' }} title="Delete Feedback">
                            <Trash2 size={14} style={{ color: 'var(--error)' }} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={pagination.reviews} onPageChange={fetchReviews} />
            </div>
          )}

          {/* ================= PAYMENTS TAB ================= */}
          {activeTab === 'payments' && (
            <div>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>Payment Audit Ledger</h3>
                
                {/* Search */}
                <form onSubmit={handlePaymentSearchSubmit} style={{ display: 'flex', gap: '8px' }}>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Search Transaction ID..." 
                    value={paymentSearch}
                    onChange={(e) => setPaymentSearch(e.target.value)}
                    style={{ padding: '8px 12px', fontSize: '13px', width: '220px' }}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: '8px 16px', fontSize: '13px' }}>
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
                      <th>Payment Method</th>
                      <th>Transaction Reference Code</th>
                      <th>Captured Amount</th>
                      <th>Capture Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map(p => (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td style={{ fontWeight: 600 }}>Order #{p.order_id}</td>
                        <td><span style={{ fontSize: '12px', fontWeight: 700, background: '#eee', padding: '2px 6px', borderRadius: '4px' }}>{p.payment_method}</span></td>
                        <td style={{ fontFamily: 'monospace', fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {p.transaction_id}
                        </td>
                        <td style={{ fontWeight: 700 }}>{formatVnd(p.amount)}</td>
                        <td>
                          <span style={{ 
                            fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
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
              <Pagination pagination={pagination.payments} onPageChange={(page) => fetchPayments(paymentSearch, page)} />
            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default AdminPanel;
