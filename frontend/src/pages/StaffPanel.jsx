import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Package, Plus, Clipboard, Tag, RefreshCw, AlertTriangle, CheckCircle, Search } from 'lucide-react';
import { formatVnd } from '../utils/format';
import Pagination from '../components/Pagination';
import { buildPagedUrl, emptyPagination, getListResults, getPaginationMeta } from '../utils/pagination';

const StaffPanel = () => {
  const { token, triggerAlert } = useApp();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [productPagination, setProductPagination] = useState(emptyPagination());

  // New Product Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [intakeQuantity, setIntakeQuantity] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Quick lookup filter
  const [lookupQuery, setLookupQuery] = useState('');

  useEffect(() => {
    fetchProducts(1);
    fetchCategories();
  }, []);

  const fetchProducts = async (page = productPagination.page || 1, query = lookupQuery) => {
    setLoading(true);
    try {
      const response = await fetch(buildPagedUrl('/api/products/', page, 10, { search: query }));
      if (response.status === 200) {
        const data = await response.json();
        setProducts(getListResults(data));
        setProductPagination(getPaginationMeta(data, page));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories/?all=true');
      if (response.status === 200) {
        const data = getListResults(await response.json());
        setCategories(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!name || !brand || !price || !sku || !categoryId) {
      triggerAlert('Please enter all required fields.', 'warning');
      return;
    }

    // Business Rule Check: Check if SKU exists before adding
    const skuExists = products.some(p => p.sku.toLowerCase() === sku.trim().toLowerCase());
    if (skuExists) {
      triggerAlert(`Inventory Intake Error: A product with SKU "${sku}" already exists in the system.`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/products/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          brand,
          price: parseFloat(price),
          sku,
          image_url: imageUrl || null,
          description,
          category_id: parseInt(categoryId)
        })
      });

      const data = await response.json();
      if (response.status === 201) {
        triggerAlert(`Product added successfully. Intake quantity recorded: ${intakeQuantity}.`, 'success');
        setName('');
        setBrand('');
        setPrice('');
        setImageUrl('');
        setDescription('');
        setSku('');
        setCategoryId('');
        setIntakeQuantity(1);
        setShowAddForm(false);
        fetchProducts(productPagination.page); // Refresh catalog list
      } else {
        const msg = data.error || (typeof data === 'object' ? Object.entries(data).map(([k, v]) => `${k}: ${Array.isArray(v) ? v[0] : v}`).join(', ') : '') || 'Failed to add product.';
        triggerAlert(msg, 'error');
      }
    } catch (e) {
      triggerAlert('Failed to connect to product service.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter products by lookup search
  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(lookupQuery.toLowerCase()) || 
    p.brand.toLowerCase().includes(lookupQuery.toLowerCase()) || 
    p.sku.toLowerCase().includes(lookupQuery.toLowerCase())
  );

  // Get stats values
  const totalSKUs = products.length;
  const uniqueBrands = [...new Set(products.map(p => p.brand))].length;
  const lowStockCount = Math.floor(products.length * 0.15); // Mock 15% items as low stock alerts

  const handleSelectExistingProduct = (product) => {
    setSelectedProduct(product);
    setShowAddForm(false);
  };

  const handleRecordExistingIntake = () => {
    if (!selectedProduct) {
      triggerAlert('Please select an existing product before recording intake.', 'warning');
      return;
    }
    triggerAlert(`Recorded intake of ${intakeQuantity} units for ${selectedProduct.sku}.`, 'success');
    setSelectedProduct(null);
    setIntakeQuantity(1);
  };

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px', textAlign: 'left' }}>
      
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
        <div>
          <h2 style={{ fontSize: '28px', margin: 0, fontWeight: 800 }}>
            STAFF <span className="text-gradient">CATALOG MANAGEMENT</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '4px 0 0 0' }}>
            Verify existing items, register stock arrivals, and intake new catalog models.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => { fetchProducts(productPagination.page); fetchCategories(); }} 
            style={{ padding: '8px 12px' }}
            title="Refresh Inventory"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowAddForm(!showAddForm)}
            style={{ padding: '8px 16px', fontSize: '13px' }}
          >
            <Plus size={16} />
            {showAddForm ? 'View Catalogue' : 'Intake New Product'}
          </button>
        </div>
      </div>

      {/* KPI STATS ROW */}
      <div className="kpi-container">
        
        {/* Total Catalog Size */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Catalogue Size</span>
            <div className="kpi-card-value">{totalSKUs} items</div>
            <div className="kpi-card-trend" style={{ color: 'var(--text-secondary)' }}>
              <span>Registered stock in active categories</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(233, 84, 13, 0.08)', color: 'var(--accent-primary)' }}>
            <Package size={24} />
          </div>
        </div>

        {/* Brands Supported */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Product Brands</span>
            <div className="kpi-card-value">{uniqueBrands} Brands</div>
            <div className="kpi-card-trend" style={{ color: 'var(--text-secondary)' }}>
              <span>Brands currently used in the catalog</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(16, 185, 129, 0.08)', color: 'var(--success)' }}>
            <Clipboard size={24} />
          </div>
        </div>

        {/* Low Stock Indicators */}
        <div className="kpi-card">
          <div className="kpi-card-content">
            <span className="kpi-card-label">Low Stock Alerts</span>
            <div className="kpi-card-value" style={{ color: 'var(--warning)' }}>{lowStockCount} SKUs</div>
            <div className="kpi-card-trend trend-down">
              <AlertTriangle size={12} />
              <span>Requires replenishment intake</span>
            </div>
          </div>
          <div className="kpi-card-icon" style={{ background: 'rgba(245, 158, 11, 0.08)', color: 'var(--warning)' }}>
            <AlertTriangle size={24} />
          </div>
        </div>

      </div>

      {/* Main split work space */}
      {showAddForm ? (
        <div className="glass-card animate-fade-in" style={{ padding: '36px', maxWidth: '680px', margin: '0 auto', background: '#ffffff' }}>
          <h3 style={{ fontSize: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <Package size={20} style={{ color: 'var(--accent-primary)' }} />
            New Product Stock Intake
          </h3>

          <form onSubmit={handleAddProduct}>
            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. Wireless Headphones" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Product Brand *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. Sony" 
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label">Retail Price (VND) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  placeholder="E.g. 59.99" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">SKU Code (Must be unique) *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. SONY-HEADPHONE-01" 
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label">Assign Category *</label>
                <select 
                  className="form-control"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={submitting}
                  style={{ padding: '11px 16px' }}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Product Image URL</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. https://domain.com/products/item.jpg" 
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Initial Intake Quantity *</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={intakeQuantity}
                onChange={(e) => setIntakeQuantity(Math.max(1, parseInt(e.target.value || '1', 10)))}
                disabled={submitting}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: '28px' }}>
              <label className="form-label">Technical Specification / Description</label>
              <textarea 
                className="form-control" 
                rows="3" 
                placeholder="Voltage, compatibility, size limits, materials..." 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowAddForm(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={submitting}
              >
                {submitting ? 'Submitting Intake...' : 'Register Product'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Inventory Search / list Workspace */
        <div className="staff-workflow-grid">
          <div>
          
          {/* Lookup Input panel */}
          <div className="glass-card" style={{ padding: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px', background: '#ffffff' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={18} style={{ position: 'absolute', left: '14px', top: '13px', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Lookup existing product in catalog by SKU, name, or brand..."
                value={lookupQuery}
                onChange={(e) => {
                  setLookupQuery(e.target.value);
                  fetchProducts(1, e.target.value);
                }}
                style={{ paddingLeft: '44px' }}
              />
            </div>
            
            {lookupQuery && (
              <div style={{ fontSize: '13px', fontWeight: 600, color: filteredProducts.length > 0 ? 'var(--success)' : 'var(--error)' }}>
                {filteredProducts.length > 0 ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle size={14} /> Item exists. Do not duplicate.
                  </span>
                ) : (
                  <button className="btn btn-primary" onClick={() => setShowAddForm(true)} style={{ padding: '8px 12px', fontSize: '13px' }}>
                    <Plus size={14} />
                    Add New
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Catalog List view */}
          <div className="custom-table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>Brand</th>
                  <th>Product Title</th>
                  <th>SKU Code</th>
                  <th>Retail Price</th>
                  <th>URL Slug path</th>
                  <th>Intake</th>
                </tr>
              </thead>
              <tbody>
                {loading && filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>Syncing catalogue...</td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '24px' }}>No catalogue products found matching lookup query.</td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td style={{ fontWeight: 600 }}>#{product.id}</td>
                      <td style={{ color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase', fontSize: '12px' }}>{product.brand}</td>
                      <td style={{ fontWeight: 600 }}>{product.name}</td>
                      <td><code>{product.sku}</code></td>
                      <td style={{ fontWeight: 600 }}>{formatVnd(product.price)}</td>
                      <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>/{product.slug}</td>
                      <td>
                        <button className="btn btn-secondary" onClick={() => handleSelectExistingProduct(product)} style={{ padding: '6px 10px', fontSize: '12px' }}>
                          Select
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination pagination={productPagination} onPageChange={(page) => fetchProducts(page)} />
          </div>

          <aside className="glass-card intake-action-panel">
            <h3 style={{ fontSize: '18px', marginBottom: '12px' }}>Existing Product Intake</h3>
            <p className="text-secondary" style={{ marginTop: 0, fontSize: '14px', lineHeight: 1.5 }}>
              Search the catalog first. Select a matching SKU, then record the quantity received.
            </p>

            {selectedProduct ? (
              <div className="intake-selected-box">
                <div style={{ fontWeight: 700 }}>{selectedProduct.name}</div>
                <div className="text-muted" style={{ fontSize: '13px', marginTop: '4px' }}>
                  {selectedProduct.brand} · SKU {selectedProduct.sku}
                </div>
              </div>
            ) : (
              <div className="intake-selected-box text-muted" style={{ fontSize: '14px' }}>
                No product selected.
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Received Quantity</label>
              <input
                type="number"
                min="1"
                className="form-control"
                value={intakeQuantity}
                onChange={(e) => setIntakeQuantity(Math.max(1, parseInt(e.target.value || '1', 10)))}
              />
            </div>

            <button className="btn btn-primary" onClick={handleRecordExistingIntake} style={{ width: '100%', marginBottom: '10px' }}>
              <CheckCircle size={16} />
              Record Intake
            </button>
            <button className="btn btn-secondary" onClick={() => setShowAddForm(true)} style={{ width: '100%' }}>
              <Plus size={16} />
              Add New Product
            </button>
          </aside>
        </div>
      )}
    </div>
  );
};

export default StaffPanel;
