import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Package, Plus, Clipboard, Tag, RefreshCw } from 'lucide-react';

const StaffPanel = () => {
  const { token, triggerAlert } = useApp();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  // New Product Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/products/');
      if (response.status === 200) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories/');
      if (response.status === 200) {
        const data = await response.json();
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
        triggerAlert('Product added successfully!', 'success');
        setName('');
        setBrand('');
        setPrice('');
        setImageUrl('');
        setDescription('');
        setSku('');
        setCategoryId('');
        setShowAddForm(false);
        fetchProducts(); // Refresh catalog
      } else {
        triggerAlert(data.error || 'Failed to add product.', 'error');
      }
    } catch (e) {
      triggerAlert('Failed to connect to product service.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '32px', margin: 0 }}>
          Staff <span className="text-gradient">Catalog Management</span>
        </h2>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button 
            className="btn btn-secondary" 
            onClick={() => { fetchProducts(); fetchCategories(); }} 
            style={{ padding: '8px 12px' }}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowAddForm(!showAddForm)}
            style={{ padding: '8px 16px', fontSize: '14px' }}
          >
            <Plus size={16} />
            {showAddForm ? 'View Catalog' : 'Add New Product'}
          </button>
        </div>
      </div>

      {showAddForm ? (
        <div className="glass-card animate-fade-in" style={{ padding: '36px', maxWidth: '640px', margin: '0 auto' }}>
          <h3 style={{ fontSize: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Package size={20} style={{ color: 'var(--accent-primary)' }} />
            Add New Product
          </h3>

          <form onSubmit={handleAddProduct}>
            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. Wireless Mouse" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Brand *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. Logitech" 
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label">Price ($) *</label>
                <input 
                  type="number" 
                  step="0.01" 
                  className="form-control" 
                  placeholder="E.g. 29.99" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">SKU Code *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. LOGI-MOU-01" 
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label className="form-label">Category *</label>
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
                <label className="form-label">Image URL</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="E.g. https://example.com/image.png" 
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: '28px' }}>
              <label className="form-label">Description</label>
              <textarea 
                className="form-control" 
                rows="3" 
                placeholder="Product characteristics and detailed specifications..." 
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
                {submitting ? 'Adding...' : 'Add Product'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Catalog List view */
        <div className="custom-table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Product ID</th>
                <th>Brand</th>
                <th>Name</th>
                <th>SKU</th>
                <th>Price</th>
                <th>Slug</th>
              </tr>
            </thead>
            <tbody>
              {loading && products.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No products in catalog.</td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id}>
                    <td style={{ fontWeight: 600 }}>#{product.id}</td>
                    <td style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{product.brand}</td>
                    <td style={{ fontWeight: 600 }}>{product.name}</td>
                    <td>{product.sku}</td>
                    <td style={{ fontWeight: 600 }}>${parseFloat(product.price).toFixed(2)}</td>
                    <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{product.slug}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StaffPanel;
