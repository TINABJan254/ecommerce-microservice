import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import Stars from '../components/Stars';
import { Search, Filter, RefreshCw, X, MessageSquare, Plus, ShoppingCart, Info } from 'lucide-react';

const Shop = () => {
  const { user, addToCart, token, triggerAlert } = useApp();
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  
  // Search & Filter State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [loading, setLoading] = useState(false);

  // Selected Product Detail Modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Write Review State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewOrderId, setReviewOrderId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Cart Qty State (in Modal)
  const [buyQty, setBuyQty] = useState(1);

  useEffect(() => {
    fetchCategories();
    fetchProducts();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories/');
      if (response.status === 200) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (e) {
      console.error('Failed to fetch categories', e);
    }
  };

  const fetchProducts = async (filters = {}) => {
    setLoading(true);
    try {
      let url = '/api/products/?';
      const params = [];
      if (filters.search !== undefined ? filters.search : search) {
        params.push(`search=${encodeURIComponent(filters.search !== undefined ? filters.search : search)}`);
      }
      if (filters.category !== undefined ? filters.category : selectedCategory) {
        params.push(`category=${encodeURIComponent(filters.category !== undefined ? filters.category : selectedCategory)}`);
      }
      if (filters.minPrice !== undefined ? filters.minPrice : minPrice) {
        params.push(`min_price=${filters.minPrice !== undefined ? filters.minPrice : minPrice}`);
      }
      if (filters.maxPrice !== undefined ? filters.maxPrice : maxPrice) {
        params.push(`max_price=${filters.maxPrice !== undefined ? filters.maxPrice : maxPrice}`);
      }
      
      const response = await fetch(url + params.join('&'));
      if (response.status === 200) {
        const data = await response.json();
        setProducts(data);
      }
    } catch (e) {
      console.error('Failed to fetch products', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchProducts();
  };

  const handleCategorySelect = (slug) => {
    setSelectedCategory(slug);
    fetchProducts({ category: slug });
  };

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    fetchProducts({ search: '', category: '', minPrice: '', maxPrice: '' });
  };

  // --- Product Modal Details & Reviews ---
  const handleOpenProduct = async (product) => {
    setSelectedProduct(product);
    setBuyQty(1);
    setShowReviewForm(false);
    setReviewOrderId('');
    setReviewRating(5);
    setReviewContent('');
    
    // Fetch product reviews (from comment-rate-service through api-gateway)
    setReviewsLoading(true);
    try {
      // Reviews route requires authentication in our comment-rate-service backend.
      // So we must forward token if logged in.
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      const response = await fetch(`/api/reviews/?product_id=${product.id}`, { headers });
      if (response.status === 200) {
        const data = await response.json();
        setReviews(data);
      } else {
        setReviews([]);
      }
    } catch (e) {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!token) {
      triggerAlert('Login required to leave reviews.', 'warning');
      return;
    }
    if (!reviewOrderId) {
      triggerAlert('Please specify the Order ID of your purchase.', 'warning');
      return;
    }
    if (!reviewContent) {
      triggerAlert('Please enter review content.', 'warning');
      return;
    }

    setReviewSubmitting(true);
    try {
      const response = await fetch('/api/reviews/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: selectedProduct.id,
          order_id: parseInt(reviewOrderId),
          rating: reviewRating,
          content: reviewContent
        })
      });

      const data = await response.json();
      if (response.status === 201) {
        triggerAlert('Review posted successfully!', 'success');
        setReviews([data, ...reviews]);
        setReviewContent('');
        setReviewOrderId('');
        setShowReviewForm(false);
      } else {
        triggerAlert(data.error || 'Failed to post review. Ensure you purchased this product in the specified order.', 'error');
      }
    } catch (e) {
      triggerAlert('Failed to connect to review service.', 'error');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleModalAddToCart = async () => {
    const success = await addToCart(selectedProduct.id, buyQty);
    if (success) {
      setSelectedProduct(null);
    }
  };

  // Review statistics
  const avgRating = reviews.length > 0 
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) 
    : '0.0';

  return (
    <div className="container animate-fade-in" style={{ paddingBottom: '60px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        
        {/* Banner Hero */}
        <div className="glass-card" style={{ 
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.1) 0%, rgba(79, 70, 229, 0.1) 100%)',
          padding: '48px',
          textAlign: 'center',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid rgba(124, 58, 237, 0.2)'
        }}>
          <h1 style={{ fontSize: '44px', margin: '0 0 12px 0' }}>
            Discover Modern <span className="text-gradient">Products</span>
          </h1>
          <p className="text-secondary" style={{ fontSize: '18px', maxWidth: '600px', margin: '0 auto' }}>
            Explore high-quality items with instant checkouts, verified shipping tracking, and secure payment logs.
          </p>
        </div>

        {/* Search & filters panel */}
        <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '12px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={18} style={{ position: 'absolute', left: '16px', top: '15px', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                className="form-control" 
                placeholder="Search products by name..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: '48px' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              Search
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            
            {/* Price inputs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Filter size={16} style={{ color: 'var(--text-secondary)' }} />
              <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-secondary)' }}>Price:</span>
              <input 
                type="number" 
                className="form-control" 
                placeholder="Min" 
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                style={{ width: '90px', padding: '8px 12px', fontSize: '14px' }}
              />
              <span className="text-muted">—</span>
              <input 
                type="number" 
                className="form-control" 
                placeholder="Max" 
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                style={{ width: '90px', padding: '8px 12px', fontSize: '14px' }}
              />
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => fetchProducts()} 
                style={{ padding: '8px 16px', fontSize: '14px' }}
              >
                Apply
              </button>
            </div>

            {/* Clear filters button */}
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={handleClearFilters}
              style={{ padding: '8px 16px', fontSize: '14px', color: 'var(--error)' }}
            >
              Clear Filters
            </button>
          </div>

          {/* Categories Tab selector */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <button
              onClick={() => handleCategorySelect('')}
              className="btn"
              style={{
                padding: '6px 16px',
                fontSize: '14px',
                background: selectedCategory === '' ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                color: selectedCategory === '' ? '#fff' : 'var(--text-secondary)',
                borderRadius: '9999px',
                border: '1px solid var(--border-color)'
              }}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategorySelect(cat.slug)}
                className="btn"
                style={{
                  padding: '6px 16px',
                  fontSize: '14px',
                  background: selectedCategory === cat.slug ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                  color: selectedCategory === cat.slug ? '#fff' : 'var(--text-secondary)',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-color)'
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid section */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)' }}>
            <RefreshCw className="animate-spin" size={32} style={{ margin: '0 auto 16px auto', animation: 'spin 1.5s linear infinite' }} />
            <p>Fetching active catalog items...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="glass-card" style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <p style={{ fontSize: '16px' }}>No products found matching your active filter criteria.</p>
          </div>
        ) : (
          <div className="grid-cols-3">
            {products.map((product) => (
              <div 
                key={product.id} 
                className="glass-card" 
                onClick={() => handleOpenProduct(product)}
                style={{ 
                  padding: '20px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '16px',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                {/* Product image placeholder with dynamic background */}
                <div style={{ 
                  background: 'linear-gradient(135deg, #27272a 0%, #18181b 100%)',
                  borderRadius: 'var(--radius-md)',
                  height: '200px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)',
                  fontSize: '14px',
                  fontWeight: 600
                }}>
                  {product.image_url ? (
                    <img 
                      src={product.image_url} 
                      alt={product.name} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                  ) : (
                    <span>No Image Available</span>
                  )}
                </div>

                <div>
                  <span style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase' }}>
                    {product.brand}
                  </span>
                  <h3 style={{ fontSize: '18px', margin: '4px 0 8px 0', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {product.name}
                  </h3>
                  <p className="text-secondary" style={{ 
                    fontSize: '14px', 
                    height: '40px', 
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical'
                  }}>
                    {product.description}
                  </p>
                </div>

                <div className="flex-between" style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                  <span style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    ${parseFloat(product.price).toFixed(2)}
                  </span>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    SKU: {product.sku}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- Detail & Review Modal --- */}
      {selectedProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 5000,
          background: 'rgba(9, 9, 11, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '800px',
            maxHeight: '90vh',
            overflowY: 'auto',
            position: 'relative',
            padding: '36px',
            textAlign: 'left'
          }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setSelectedProduct(null)}
              style={{ position: 'absolute', right: '24px', top: '24px', padding: '8px' }}
            >
              <X size={16} />
            </button>

            <div className="grid-cols-2" style={{ gap: '32px', marginBottom: '32px' }}>
              {/* Product preview */}
              <div style={{ 
                background: 'linear-gradient(135deg, #27272a 0%, #18181b 100%)',
                borderRadius: 'var(--radius-lg)',
                height: '280px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)'
              }}>
                {selectedProduct.image_url ? (
                  <img 
                    src={selectedProduct.image_url} 
                    alt={selectedProduct.name} 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-lg)' }}
                  />
                ) : (
                  <span>No Image</span>
                )}
              </div>

              {/* Specs and actions */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <span style={{ fontSize: '13px', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase' }}>
                    {selectedProduct.brand}
                  </span>
                  <h2 style={{ fontSize: '26px', margin: '4px 0 8px 0' }}>{selectedProduct.name}</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '8px 0' }}>
                    <Stars rating={parseFloat(avgRating)} />
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{avgRating}</span>
                    <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>({reviews.length} reviews)</span>
                  </div>
                </div>

                <p className="text-secondary" style={{ fontSize: '15px' }}>{selectedProduct.description}</p>

                <div style={{ fontSize: '28px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  ${parseFloat(selectedProduct.price).toFixed(2)}
                </div>

                <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  SKU Code: {selectedProduct.sku}
                </div>

                {/* Add to Cart Area (For CUSTOMER) */}
                {user && user.role === 'CUSTOMER' && (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: 'auto', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
                      <button 
                        className="btn" 
                        onClick={() => setBuyQty(Math.max(1, buyQty - 1))}
                        style={{ padding: '8px 14px', background: 'transparent', border: 'none' }}
                      >
                        -
                      </button>
                      <span style={{ width: '30px', textAlign: 'center', fontWeight: 600 }}>{buyQty}</span>
                      <button 
                        className="btn" 
                        onClick={() => setBuyQty(buyQty + 1)}
                        style={{ padding: '8px 14px', background: 'transparent', border: 'none' }}
                      >
                        +
                      </button>
                    </div>

                    <button className="btn btn-primary" onClick={handleModalAddToCart} style={{ flex: 1 }}>
                      <ShoppingCart size={18} />
                      Add to Cart
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* --- Reviews Section --- */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '32px' }}>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MessageSquare size={20} style={{ color: 'var(--accent-primary)' }} />
                  Customer Reviews
                </h3>

                {user && user.role === 'CUSTOMER' && !showReviewForm && (
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => setShowReviewForm(true)}
                    style={{ padding: '8px 16px', fontSize: '14px' }}
                  >
                    Write a Review
                  </button>
                )}
              </div>

              {/* Write Review Form overlay */}
              {showReviewForm && (
                <form onSubmit={handleAddReview} className="glass-card" style={{ padding: '20px', marginBottom: '24px', background: 'var(--bg-secondary)' }}>
                  <h4 style={{ marginBottom: '16px' }}>Write your product review</h4>
                  
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Order ID (Required for purchase verification)</label>
                      <input 
                        type="number" 
                        className="form-control" 
                        placeholder="E.g. 5" 
                        value={reviewOrderId}
                        onChange={(e) => setReviewOrderId(e.target.value)}
                        required
                      />
                      <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '4px' }}>
                        * Downstream services will verify that you bought this product in this order.
                      </small>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Your Rating</label>
                      <div style={{ paddingTop: '8px' }}>
                        <Stars rating={reviewRating} onChange={setReviewRating} size={24} />
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Comment</label>
                    <textarea 
                      className="form-control" 
                      rows="3" 
                      placeholder="Share your thoughts about the product..." 
                      value={reviewContent}
                      onChange={(e) => setReviewContent(e.target.value)}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                    <button 
                      type="button" 
                      className="btn btn-secondary" 
                      onClick={() => setShowReviewForm(false)}
                      style={{ padding: '8px 16px', fontSize: '14px' }}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary" 
                      style={{ padding: '8px 16px', fontSize: '14px' }}
                      disabled={reviewSubmitting}
                    >
                      {reviewSubmitting ? 'Posting...' : 'Submit Review'}
                    </button>
                  </div>
                </form>
              )}

              {/* Reviews List */}
              {reviewsLoading ? (
                <p style={{ color: 'var(--text-muted)' }}>Loading review logs...</p>
              ) : reviews.length === 0 ? (
                <div style={{ 
                  background: 'var(--bg-secondary)', 
                  padding: '24px', 
                  borderRadius: 'var(--radius-md)', 
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  border: '1px dashed var(--border-color)'
                }}>
                  No reviews left for this product yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {reviews.map((rev) => (
                    <div 
                      key={rev.id} 
                      style={{ 
                        background: 'var(--bg-secondary)', 
                        padding: '20px', 
                        borderRadius: 'var(--radius-md)', 
                        border: '1px solid var(--border-color)' 
                      }}
                    >
                      <div className="flex-between" style={{ marginBottom: '8px' }}>
                        <span style={{ fontWeight: 600, fontSize: '14px' }}>
                          Verified Customer (ID: {rev.user_id})
                        </span>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {new Date(rev.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div style={{ marginBottom: '10px' }}>
                        <Stars rating={rev.rating} size={14} />
                      </div>
                      <p className="text-secondary" style={{ fontSize: '14px', margin: 0 }}>{rev.content}</p>
                      <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '6px', fontSize: '11px' }}>
                        Verified order: #{rev.order_id}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Shop;
