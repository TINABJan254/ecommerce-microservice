import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import Stars from '../components/Stars';
import { RefreshCw, X, MessageSquare, Plus, ShoppingCart, Info, ChevronDown, Clock, ShieldCheck } from 'lucide-react';
import { formatVnd } from '../utils/format';
import Pagination from '../components/Pagination';
import { buildPagedUrl, emptyPagination, getListResults, getPaginationMeta } from '../utils/pagination';

const Shop = () => {
  const { 
    user, 
    addToCart, 
    token, 
    triggerAlert, 
    searchQuery, 
    setSearchQuery, 
    selectedCategory, 
    setSelectedCategory 
  } = useApp();
  
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [reviewStats, setReviewStats] = useState({});
  const [productPagination, setProductPagination] = useState(emptyPagination(12));
  
  // Search & Filter local states
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [loading, setLoading] = useState(false);

  // Selected Product Detail Modal
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Write Review State
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [canReviewSelectedProduct, setCanReviewSelectedProduct] = useState(false);
  const [eligibleReviewOrders, setEligibleReviewOrders] = useState([]);
  const [reviewOrderId, setReviewOrderId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Cart Qty State (in Modal)
  const [buyQty, setBuyQty] = useState(1);

  // Accordion inside Detail Modal
  const [activeAccordion, setActiveAccordion] = useState(null);

  // Countdown timer state
  const [countdown, setCountdown] = useState({ days: 543, hours: 5, minutes: 59, seconds: 34 });

  // Countdown useEffect
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else if (prev.days > 0) {
          return { days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        } else {
          return { days: 543, hours: 5, minutes: 59, seconds: 34 };
        }
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchCategories();
    fetchProducts({ search: searchQuery, category: selectedCategory, page: 1 });
  }, [searchQuery, selectedCategory, token]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories/?all=true');
      if (response.status === 200) {
        const data = await response.json();
        setCategories(getListResults(data));
      }
    } catch (e) {
      console.error('Failed to fetch categories', e);
    }
  };

  const fetchProducts = async (filters = {}) => {
    setLoading(true);
    try {
      const params = {};
      
      const searchVal = filters.search !== undefined ? filters.search : search;
      const catVal = filters.category !== undefined ? filters.category : selectedCategory;
      const minVal = filters.minPrice !== undefined ? filters.minPrice : minPrice;
      const maxVal = filters.maxPrice !== undefined ? filters.maxPrice : maxPrice;
      const page = filters.page || productPagination.page || 1;

      if (searchVal) params.search = searchVal;
      if (catVal) params.category = catVal;
      if (minVal) params.min_price = minVal;
      if (maxVal) params.max_price = maxVal;
      
      const response = await fetch(buildPagedUrl('/api/products/', page, 12, params));
      if (response.status === 200) {
        const data = await response.json();
        const productList = getListResults(data);
        setProducts(productList);
        setProductPagination(getPaginationMeta(data, page, 12));
        fetchReviewStats(productList);
      }
    } catch (e) {
      console.error('Failed to fetch products', e);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewStats = async (productList) => {
    if (!token || !productList.length) {
      setReviewStats({});
      return;
    }

    try {
      const response = await fetch('/api/reviews/?all=true', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.status !== 200) {
        setReviewStats({});
        return;
      }

      const reviewsData = getListResults(await response.json());
      const stats = {};
      productList.forEach(product => {
        const productReviews = reviewsData.filter(review => review.product_id === product.id);
        const count = productReviews.length;
        const avg = count > 0
          ? productReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / count
          : 0;
        stats[product.id] = { avg, count };
      });
      setReviewStats(stats);
    } catch (e) {
      setReviewStats({});
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(search);
  };

  const handleCategorySelect = (slug) => {
    setSelectedCategory(slug);
  };

  const handleClearFilters = () => {
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
    setSelectedCategory('');
    fetchProducts({ search: '', category: '', minPrice: '', maxPrice: '', page: 1 });
  };

  const toggleAccordion = (name) => {
    setActiveAccordion(activeAccordion === name ? null : name);
  };

  // --- Product Modal Details & Reviews ---
  const handleOpenProduct = async (product) => {
    setSelectedProduct(product);
    setBuyQty(1);
    setShowReviewForm(false);
    setCanReviewSelectedProduct(false);
    setEligibleReviewOrders([]);
    setReviewOrderId('');
    setReviewRating(5);
    setReviewContent('');
    setActiveAccordion(null);
    
    // Fetch product reviews (from comment-rate-service through api-gateway)
    setReviewsLoading(true);
    try {
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      const response = await fetch(`/api/reviews/?product_id=${product.id}&all=true`, { headers });
      let productReviews = [];
      if (response.status === 200) {
        const data = await response.json();
        productReviews = getListResults(data);
        setReviews(productReviews);
      } else {
        setReviews([]);
      }

      if (user?.role === 'CUSTOMER' && token) {
        const ordersResponse = await fetch('/api/orders/?all=true', { headers });
        if (ordersResponse.status === 200) {
          const orders = getListResults(await ordersResponse.json());
          const eligibleOrders = orders.filter(order =>
            ['PAID', 'COMPLETED'].includes(order.status) &&
            order.items?.some(item => item.product_id === product.id)
          );
          const hasReviewed = productReviews.some(review => review.user_id === user.id);
          setEligibleReviewOrders(eligibleOrders);
          setCanReviewSelectedProduct(eligibleOrders.length > 0 && !hasReviewed);
          setReviewOrderId(eligibleOrders[0]?.id ? String(eligibleOrders[0].id) : '');
        }
      }
    } catch (e) {
      setReviews([]);
      setCanReviewSelectedProduct(false);
      setEligibleReviewOrders([]);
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
      
      {/* 1. SLIDER & PROMO BANNERS HERO SECTION */}
      <div className="hero-slider-container">
        
        {/* Main Banner Slider */}
        <div className="main-slide" style={{
          background: 'linear-gradient(135deg, rgba(23, 23, 23, 0.95) 0%, rgba(30, 30, 30, 0.9) 100%)',
          border: '1px solid #27272a',
          color: '#ffffff',
          textAlign: 'left'
        }}>
          {/* Subtle overlay graphic */}
          <div style={{ position: 'absolute', right: '10%', top: '10%', opacity: 0.15 }}>
            <RefreshCw size={240} className="animate-spin" style={{ animationDuration: '40s' }} />
          </div>

          <div style={{ zIndex: 1, maxWidth: '500px' }}>
            <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Online Store
            </span>
            <h1 style={{ fontSize: '42px', fontWeight: 800, margin: '12px 0 20px 0', lineHeight: 1.1, color: '#ffffff' }}>
              DISCOVER PRODUCTS<br />FOR EVERY NEED
            </h1>
            <p style={{ color: '#a1a1aa', fontSize: '15px', marginBottom: '28px', lineHeight: 1.5 }}>
              Browse categories, compare prices, read verified reviews, and place orders from one ecommerce catalog.
            </p>
            <button 
              className="btn btn-primary"
              onClick={() => { setSelectedCategory(''); setSearchQuery(''); }}
              style={{ padding: '12px 24px', fontSize: '15px' }}
            >
              Shop All Products
            </button>
          </div>
        </div>

        {/* Side Banner Col */}
        <div className="side-banner-col">
          
          {/* Dynamic category banner */}
          <div className="side-banner-card" style={{
            background: 'linear-gradient(135deg, #09090b 0%, #18181b 100%)',
            border: '1px solid #27272a',
            color: '#ffffff'
          }}>
            <span style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: 600 }}>Featured Category</span>
            <h3 style={{ fontSize: '20px', fontWeight: 700, margin: '4px 0 8px 0', color: '#ffffff' }}>{categories[0]?.name || 'New Arrivals'}</h3>
            <p style={{ fontSize: '13px', color: '#71717a', margin: '0 0 16px 0' }}>{categories[0]?.description || 'Explore recently added products in the catalog.'}</p>
            <a href="#shop" onClick={(e) => { e.preventDefault(); handleCategorySelect(categories[0]?.slug || ''); }} style={{ color: 'var(--accent-primary)', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              SHOP NOW →
            </a>
          </div>

          {/* Dynamic category banner */}
          <div className="side-banner-card" style={{
            background: 'linear-gradient(135deg, var(--accent-primary) 0%, #d84300 100%)',
            border: 'none',
            color: '#ffffff'
          }}>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>Popular Category</span>
            <h3 style={{ fontSize: '20px', fontWeight: 700, margin: '4px 0 8px 0', color: '#ffffff' }}>{categories[1]?.name || 'Best Sellers'}</h3>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', margin: '0 0 16px 0' }}>{categories[1]?.description || 'Find products customers are buying most.'}</p>
            <a href="#shop" onClick={(e) => { e.preventDefault(); handleCategorySelect(categories[1]?.slug || ''); }} style={{ color: '#ffffff', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'underline' }}>
              SHOP NOW →
            </a>
          </div>

        </div>

      </div>

      {/* 2. SPLIT LAYOUT: FILTERS SIDEBAR + PRODUCT GRID */}
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '32px', textAlign: 'left' }}>
        
        {/* Filters Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid var(--border-color)', paddingBottom: '10px', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Filter By</h3>
            <button 
              onClick={handleClearFilters}
              style={{ background: 'none', border: 'none', color: 'var(--error)', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
            >
              Clear All
            </button>
          </div>
          
          {/* Price Range */}
          <div className="filter-section">
            <div className="filter-title">Price Range</div>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '8px' }}>
              <input 
                type="number" 
                className="form-control" 
                placeholder="Min" 
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                style={{ padding: '8px 10px', fontSize: '13px' }}
              />
              <span style={{ color: 'var(--text-muted)' }}>—</span>
              <input 
                type="number" 
                className="form-control" 
                placeholder="Max" 
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                style={{ padding: '8px 10px', fontSize: '13px' }}
              />
            </div>
            <button 
              className="btn btn-secondary" 
              onClick={() => fetchProducts()} 
              style={{ width: '100%', padding: '8px 12px', fontSize: '13px', marginTop: '12px' }}
            >
              Apply Filter
            </button>
          </div>

          {/* Product category */}
          <div className="filter-section">
            <div className="filter-title">Category</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', cursor: 'pointer' }}>
                <input
                  type="radio"
                  name="category-filter"
                  checked={selectedCategory === ''}
                  onChange={() => handleCategorySelect('')}
                />
                <span>All Categories</span>
              </label>
              {categories.length === 0 ? (
                <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>No categories found</span>
              ) : categories.map(category => (
                <label key={category.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="category-filter"
                    checked={selectedCategory === category.slug}
                    onChange={() => handleCategorySelect(category.slug)}
                  />
                  <span>{category.name}</span>
                </label>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Catalog List */}
        <div>
          
          {/* Categories Tab Selector bar */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px' }}>
            <button
              onClick={() => handleCategorySelect('')}
              className="btn"
              style={{
                padding: '8px 18px',
                fontSize: '13px',
                background: selectedCategory === '' ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                color: selectedCategory === '' ? '#fff' : 'var(--text-secondary)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-color)',
                cursor: 'pointer'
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
                  padding: '8px 18px',
                  fontSize: '13px',
                  background: selectedCategory === cat.slug ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                  color: selectedCategory === cat.slug ? '#fff' : 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer'
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Loader or Grid */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-secondary)' }}>
              <RefreshCw className="animate-spin" size={36} style={{ margin: '0 auto 16px auto', color: 'var(--accent-primary)' }} />
              <p style={{ fontWeight: 500 }}>Updating catalog elements...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="glass-card" style={{ padding: '80px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Info size={40} style={{ color: 'var(--text-muted)', marginBottom: '16px' }} />
              <p style={{ fontSize: '15px' }}>No catalog products found matching active filters.</p>
            </div>
          ) : (
            <>
              <div className="grid-cols-3">
                {products.map((product) => (
                  <div 
                    key={product.id} 
                    className="product-card-wrapper" 
                    onClick={() => handleOpenProduct(product)}
                  >
                  {/* Image Display */}
                  <div style={{ 
                    background: '#f9f9f9',
                    borderRadius: 'var(--radius-md)',
                    height: '220px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                    overflow: 'hidden',
                    border: '1px solid #f0f0f0'
                  }}>
                    {product.image_url ? (
                      <img 
                        src={product.image_url} 
                        alt={product.name} 
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Product Image</span>
                    )}
                  </div>

                  {/* Category & title */}
                  <div style={{ textAlign: 'left' }}>
                    <span style={{ fontSize: '11px', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {product.category_details?.name || 'Product'}
                    </span>
                    <h3 style={{ fontSize: '16px', margin: '4px 0 8px 0', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {product.name}
                    </h3>
                    
                    {/* Stars component */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '8px' }}>
                      <Stars rating={reviewStats[product.id]?.avg || 0} size={13} />
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        ({reviewStats[product.id]?.count || 0})
                      </span>
                    </div>
                  </div>

                  {/* Price info & Add buttons */}
                  <div className="flex-between" style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #f3f4f6' }}>
                    <div>
                      <span className="price-sale">{formatVnd(product.price)}</span>
                    </div>
                    
                    <button 
                      className="btn btn-primary"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product.id, 1);
                      }}
                      style={{ padding: '6px 10px', borderRadius: 'var(--radius-sm)' }}
                      title="Quick Add to Cart"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  </div>
                ))}
              </div>
              <Pagination
                pagination={productPagination}
                onPageChange={(page) => fetchProducts({ page })}
              />
            </>
          )}

        </div>

      </div>

      {/* 3. PREMIUM DETAIL & REVIEWS MODAL */}
      {selectedProduct && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 5000,
          background: 'rgba(17, 17, 17, 0.75)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <div className="glass-card animate-fade-in" style={{
            width: '100%',
            maxWidth: '960px',
            maxHeight: '92vh',
            overflowY: 'auto',
            position: 'relative',
            padding: '36px',
            textAlign: 'left',
            background: '#ffffff'
          }}>
            
            {/* Close button */}
            <button 
              className="btn btn-secondary" 
              onClick={() => setSelectedProduct(null)}
              style={{ position: 'absolute', right: '24px', top: '24px', padding: '8px', zIndex: 100 }}
            >
              <X size={16} />
            </button>

            {/* Split cols */}
            <div className="grid-cols-2" style={{ gap: '40px', marginBottom: '32px' }}>
              
              {/* Left Column: Image with gallery mockups */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ 
                  background: '#f9f9f9',
                  borderRadius: 'var(--radius-lg)',
                  height: '320px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)',
                  overflow: 'hidden'
                }}>
                  {selectedProduct.image_url ? (
                    <img 
                      src={selectedProduct.image_url} 
                      alt={selectedProduct.name} 
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <span style={{ fontWeight: 600 }}>Product Image</span>
                  )}
                </div>

                {/* Thumbnails list */}
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                  {[1, 2, 3, 4].map(idx => (
                    <div 
                      key={idx} 
                      style={{ 
                        width: '64px', 
                        height: '64px', 
                        borderRadius: 'var(--radius-md)', 
                        border: idx === 1 ? '2px solid var(--accent-primary)' : '1px solid var(--border-color)',
                        background: '#fcfcfc',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden'
                      }}
                      onClick={() => triggerAlert('Selected thumbnail gallery preview', 'info')}
                    >
                      {selectedProduct.image_url ? (
                        <img src={selectedProduct.image_url} alt="thumbnail" style={{ width: '80%', height: '80%', objectFit: 'contain', opacity: idx === 1 ? 1 : 0.6 }} />
                      ) : (
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Pre_{idx}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Spec info & Buy action */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <span style={{ fontSize: '12px', color: 'var(--accent-primary)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {selectedProduct.category_details?.name || 'Product'}
                  </span>
                  <h2 style={{ fontSize: '24px', fontWeight: 700, margin: '4px 0 8px 0', color: 'var(--text-primary)' }}>
                    {selectedProduct.name}
                  </h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Stars rating={parseFloat(avgRating) || 0} size={15} />
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>{avgRating}</span>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>({reviews.length} customer reviews)</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                  <span style={{ fontSize: '28px', fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {formatVnd(selectedProduct.price)}
                  </span>
                </div>

                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: '0', lineHeight: 1.5 }}>
                  {selectedProduct.description || 'This product is part of the ecommerce catalog and is ready to add to your cart.'}
                </p>

                {/* Countdown timer clock */}
                <div className="countdown-container">
                  <Clock size={16} style={{ color: 'var(--accent-primary)' }} />
                  <span style={{ fontSize: '13px', fontWeight: 700, marginRight: '8px' }}>Hurry Up! Sale Ends In:</span>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <div className="countdown-box">
                      <span className="countdown-value">{countdown.days}</span>
                      <span className="countdown-label">Days</span>
                    </div>
                    <div className="countdown-box">
                      <span className="countdown-value">{String(countdown.hours).padStart(2, '0')}</span>
                      <span className="countdown-label">Hrs</span>
                    </div>
                    <div className="countdown-box">
                      <span className="countdown-value">{String(countdown.minutes).padStart(2, '0')}</span>
                      <span className="countdown-label">Mins</span>
                    </div>
                    <div className="countdown-box">
                      <span className="countdown-value">{String(countdown.seconds).padStart(2, '0')}</span>
                      <span className="countdown-label">Secs</span>
                    </div>
                  </div>
                </div>

                {/* Stock bar status */}
                <div style={{ fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }} />
                  <strong style={{ color: '#10b981' }}>In Stock</strong>
                </div>

                {/* Quantity + cart actions */}
                {user && user.role === 'CUSTOMER' ? (
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', background: 'var(--bg-secondary)' }}>
                      <button 
                        className="btn" 
                        onClick={() => setBuyQty(Math.max(1, buyQty - 1))}
                        style={{ padding: '10px 14px', background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >
                        -
                      </button>
                      <span style={{ width: '30px', textAlign: 'center', fontWeight: 600 }}>{buyQty}</span>
                      <button 
                        className="btn" 
                        onClick={() => setBuyQty(buyQty + 1)}
                        style={{ padding: '10px 14px', background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >
                        +
                      </button>
                    </div>

                    <button 
                      className="btn btn-primary" 
                      onClick={handleModalAddToCart} 
                      style={{ flex: 1, padding: '12px 24px', fontSize: '14px' }}
                    >
                      <ShoppingCart size={16} />
                      Add to Cart
                    </button>
                    
                    <button 
                      className="btn btn-secondary" 
                      onClick={handleModalAddToCart} 
                      style={{ background: '#111111', color: '#ffffff', border: 'none', padding: '12px 24px', fontSize: '14px', flex: 1 }}
                    >
                      Buy It Now
                    </button>
                  </div>
                ) : !user ? (
                  <div style={{ marginTop: '10px', padding: '12px', background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 'var(--radius-md)', color: '#92400e', fontSize: '13px', fontWeight: 500 }}>
                    Please login as a Customer to buy or add items to your cart.
                  </div>
                ) : null}

                {/* Metadata list */}
                <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '4px', borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '8px' }}>
                  <div><strong style={{ color: 'var(--text-secondary)' }}>SKU:</strong> {selectedProduct.sku}</div>
                  <div><strong style={{ color: 'var(--text-secondary)' }}>Category:</strong> {selectedProduct.category_details?.name || (selectedProduct.category_id ? `Category #${selectedProduct.category_id}` : 'General')}</div>
                </div>

              </div>

            </div>

            {/* Spec Accordions */}
            <div style={{ marginBottom: '32px' }}>
              {[
                { 
                  id: 'shipping', 
                  title: 'Shipping & Returns Policy', 
                  content: `Free standard shipping on orders over ${formatVnd(500000)} within national boundaries. Express delivery options (1-2 days) are available at checkout. Returns are accepted within 30 days of receiving the order, provided items remain in original packaging.` 
                },
                { 
                  id: 'materials', 
                  title: 'Description', 
                  content: selectedProduct.description || 'No product description has been provided yet.' 
                }
              ].map(item => (
                <div key={item.id} className="detail-accordion">
                  <div 
                    className="detail-accordion-header" 
                    onClick={() => toggleAccordion(item.id)}
                  >
                    <span>{item.title}</span>
                    <ChevronDown 
                      size={16} 
                      style={{ 
                        transform: activeAccordion === item.id ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s' 
                      }} 
                    />
                  </div>
                  {activeAccordion === item.id && (
                    <div className="detail-accordion-content">
                      {item.content}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Reviews Section */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '32px' }}>
              <div className="flex-between" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                  <MessageSquare size={20} style={{ color: 'var(--accent-primary)' }} />
                  Customer Reviews
                </h3>

                {user && user.role === 'CUSTOMER' && canReviewSelectedProduct && !showReviewForm && (
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => setShowReviewForm(true)}
                    style={{ padding: '8px 16px', fontSize: '13px' }}
                  >
                    Write a Review
                  </button>
                )}
              </div>

              {/* Write Review Form Overlay */}
              {showReviewForm && (
                <form onSubmit={handleAddReview} className="glass-card" style={{ padding: '24px', marginBottom: '28px', background: '#fafafa' }}>
                  <h4 style={{ marginBottom: '16px', fontWeight: 600 }}>Submit Product Feedback</h4>
                  
                  <div className="grid-cols-2">
                    <div className="form-group">
                      <label className="form-label">Order ID (Required for Verified Purchase badge)</label>
                      <select
                        className="form-control" 
                        value={reviewOrderId}
                        onChange={(e) => setReviewOrderId(e.target.value)}
                        required
                        style={{ padding: '11px 16px' }}
                      >
                        {eligibleReviewOrders.map(order => (
                          <option key={order.id} value={order.id}>Order #{order.id}</option>
                        ))}
                      </select>
                      <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
                        * The review service will authenticate that this order was paid and contains this product.
                      </small>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Review Star Rating</label>
                      <div style={{ paddingTop: '8px' }}>
                        <Stars rating={reviewRating} onChange={setReviewRating} size={24} />
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Comment Description</label>
                    <textarea 
                      className="form-control" 
                      rows="3" 
                      placeholder="Share your experience with this product..." 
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
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-primary" 
                      disabled={reviewSubmitting}
                    >
                      {reviewSubmitting ? 'Submitting...' : 'Post Review'}
                    </button>
                  </div>
                </form>
              )}

              {/* Reviews List */}
              {reviewsLoading ? (
                <p style={{ color: 'var(--text-muted)' }}>Syncing review logs...</p>
              ) : reviews.length === 0 ? (
                <div style={{ 
                  background: '#fafafa', 
                  padding: '32px', 
                  borderRadius: 'var(--radius-md)', 
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  border: '1px dashed var(--border-color)'
                }}>
                  No reviews posted for this product yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {reviews.map((rev) => (
                    <div 
                      key={rev.id} 
                      style={{ 
                        background: '#ffffff', 
                        padding: '20px', 
                        borderRadius: 'var(--radius-md)', 
                        border: '1px solid var(--border-color)' 
                      }}
                    >
                      <div className="flex-between" style={{ marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontWeight: 600, fontSize: '14px' }}>
                            Customer ID: {rev.user_id}
                          </span>
                          <span className="badge badge-paid" style={{ display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '10px', padding: '1px 6px' }}>
                            <ShieldCheck size={10} /> Verified Purchase
                          </span>
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {new Date(rev.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <div style={{ marginBottom: '10px' }}>
                        <Stars rating={rev.rating} size={14} />
                      </div>
                      
                      <p className="text-secondary" style={{ fontSize: '14px', margin: 0, lineHeight: 1.4 }}>{rev.content}</p>
                      
                      <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '8px', fontSize: '11px' }}>
                        Linked to Purchase Order: #{rev.order_id}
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
