import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ShoppingCart, LogOut, LayoutDashboard, ShoppingBag, Shield, User, Phone, Heart, ChevronDown, Tag } from 'lucide-react';

const Navbar = ({ currentTab, setTab }) => {
  const { user, cart, logoutUser, setSearchQuery, setSelectedCategory } = useApp();
  const [categories, setCategories] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [showCatMenu, setShowCatMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const cartCount = cart.items ? cart.items.reduce((acc, item) => acc + item.quantity, 0) : 0;

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories/');
      if (response.status === 200) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (e) {
      console.error('Failed to fetch categories in navbar', e);
    }
  };

  const handleTabChange = (e, tab) => {
    e.preventDefault();
    setTab(tab);
    setShowCatMenu(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(searchInput);
    setTab('shop');
  };

  const handleCategorySelect = (e, slug) => {
    e.preventDefault();
    setSelectedCategory(slug);
    setTab('shop');
    setShowCatMenu(false);
  };

  const handleHomeClick = (e) => {
    e.preventDefault();
    setSearchInput('');
    setSearchQuery('');
    setSelectedCategory('');
    setTab('shop');
    setShowCatMenu(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', marginBottom: '24px' }}>
      
      {/* 1. TOP ANNOUNCEMENT BAR */}
      <div className="announcement-bar">
        <div className="container flex-between">
          <div>Welcome to T-Ecommerce</div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            {user && user.role === 'CUSTOMER' && (
              <a href="#orders" onClick={(e) => handleTabChange(e, 'orders')} style={{ color: 'inherit', fontSize: '13px' }}>Track Order</a>
            )}
            <span style={{ opacity: 0.3 }}>|</span>
            <span style={{ fontSize: '13px' }}>Help Center</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span style={{ fontSize: '13px' }}>USD $</span>
            <span style={{ opacity: 0.3 }}>|</span>
            <span style={{ fontSize: '13px' }}>English</span>
          </div>
        </div>
      </div>

      {/* 2. MAIN HEADER ROW */}
      <div style={{
        background: '#ffffff',
        padding: '20px 0',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div className="container flex-between" style={{ gap: '20px' }}>
          
          {/* Logo */}
          <a 
            href="#shop" 
            onClick={handleHomeClick}
            style={{ 
              fontSize: '28px',
              fontWeight: 850,
              color: '#111111',
              letterSpacing: '-1px',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            T-<span style={{ color: 'var(--accent-primary)' }}>ECOMMERCE</span>
          </a>

          {/* Large Central Search Input */}
          <form onSubmit={handleSearchSubmit} className="header-search-container" style={{ margin: '0' }}>
            <input 
              type="text" 
              className="header-search-input" 
              placeholder="Search products by name or keyword..." 
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="header-search-btn">
              SEARCH
            </button>
          </form>

          {/* Hotline Box */}
          <div className="header-phone-box" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ background: 'rgba(233, 84, 13, 0.08)', padding: '8px', borderRadius: '50%' }}>
              <Phone size={18} style={{ color: 'var(--accent-primary)' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>Support</span>
              <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-primary)' }}>9876-543-210</span>
            </div>
          </div>

          {/* Icons Box */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            
            {/* Wishlist */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', position: 'relative' }} title="Wishlist">
              <Heart size={20} style={{ color: 'var(--text-primary)' }} />
              <span style={{
                position: 'absolute',
                top: '-8px',
                right: '-8px',
                background: 'var(--accent-primary)',
                color: '#fff',
                fontSize: '10px',
                fontWeight: 750,
                borderRadius: '50%',
                width: '16px',
                height: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>0</span>
            </div>

            {/* Cart Icon & Info */}
            <a 
              href="#cart" 
              onClick={(e) => handleTabChange(e, 'cart')}
              style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}
              title="Shopping Cart"
            >
              <div style={{ position: 'relative' }}>
                <ShoppingBag size={20} style={{ color: 'var(--text-primary)' }} />
                {cartCount > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-8px',
                    right: '-8px',
                    background: 'var(--accent-primary)',
                    color: '#fff',
                    fontSize: '10px',
                    fontWeight: 750,
                    borderRadius: '50%',
                    width: '16px',
                    height: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>{cartCount}</span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', fontSize: '12px', lineHeight: 1.1 }}>
                <span style={{ color: 'var(--text-secondary)' }}>${parseFloat(cart.total_amount).toFixed(2)}</span>
                <span style={{ fontWeight: '600' }}>My Cart</span>
              </div>
            </a>

            {/* User Dropdown */}
            {user ? (
              <div style={{ position: 'relative' }}>
                <button 
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="btn btn-secondary"
                  style={{ 
                    padding: '6px 12px', 
                    fontSize: '13px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '6px',
                    borderColor: 'var(--border-color)' 
                  }}
                >
                  <User size={16} />
                  <span>Hi, {user.username}</span>
                  <ChevronDown size={14} />
                </button>
                {showUserMenu && (
                  <div style={{ 
                    position: 'absolute', 
                    top: '100%', 
                    right: 0, 
                    background: '#ffffff', 
                    border: '1px solid var(--border-color)', 
                    borderRadius: 'var(--radius-md)', 
                    zIndex: 1000, 
                    minWidth: '150px', 
                    boxShadow: 'var(--shadow-lg)', 
                    marginTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                  }}>
                    <span style={{ 
                      padding: '10px 12px', 
                      fontSize: '11px', 
                      fontWeight: 700, 
                      color: 'var(--text-secondary)',
                      background: '#f8f8f8',
                      borderBottom: '1px solid var(--border-color)'
                    }}>
                      ROLE: {user.role}
                    </span>
                    {user.role === 'ADMIN' && (
                      <button 
                        onClick={(e) => { handleTabChange(e, 'admin'); setShowUserMenu(false); }}
                        className="btn" 
                        style={{ width: '100%', justifyContent: 'flex-start', background: 'transparent', padding: '8px 12px', fontSize: '13px', borderRadius: 0, border: 'none', cursor: 'pointer' }}
                      >
                        <Shield size={14} style={{ marginRight: '6px' }} /> Admin Panel
                      </button>
                    )}
                    {user.role === 'STAFF' && (
                      <button 
                        onClick={(e) => { handleTabChange(e, 'staff'); setShowUserMenu(false); }}
                        className="btn" 
                        style={{ width: '100%', justifyContent: 'flex-start', background: 'transparent', padding: '8px 12px', fontSize: '13px', borderRadius: 0, border: 'none', cursor: 'pointer' }}
                      >
                        <LayoutDashboard size={14} style={{ marginRight: '6px' }} /> Staff Panel
                      </button>
                    )}
                    {user.role === 'CUSTOMER' && (
                      <button 
                        onClick={(e) => { handleTabChange(e, 'orders'); setShowUserMenu(false); }}
                        className="btn" 
                        style={{ width: '100%', justifyContent: 'flex-start', background: 'transparent', padding: '8px 12px', fontSize: '13px', borderRadius: 0, border: 'none', cursor: 'pointer' }}
                      >
                        <ShoppingCart size={14} style={{ marginRight: '6px' }} /> My Orders
                      </button>
                    )}
                    <button 
                      onClick={() => { logoutUser(); setShowUserMenu(false); }}
                      className="btn" 
                      style={{ 
                        width: '100%', 
                        justifyContent: 'flex-start', 
                        background: 'transparent', 
                        padding: '8px 12px', 
                        fontSize: '13px', 
                        color: 'var(--error)',
                        borderRadius: 0,
                        borderTop: '1px solid var(--border-color)',
                        borderBottom: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      <LogOut size={14} style={{ marginRight: '6px' }} /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a 
                href="#login" 
                onClick={(e) => handleTabChange(e, 'login')} 
                className="btn btn-primary"
                style={{ padding: '8px 16px', fontSize: '13px', borderRadius: 'var(--radius-md)' }}
              >
                Sign In
              </a>
            )}

          </div>

        </div>
      </div>

      {/* 3. NAVIGATION BAR (Mau Cam) */}
      <div style={{
        background: 'var(--accent-primary)',
        color: '#ffffff',
        padding: '0',
        boxShadow: '0 4px 12px rgba(233, 84, 13, 0.15)',
        zIndex: 100
      }}>
        <div className="container flex-between" style={{ height: '48px' }}>
          <div style={{ display: 'flex', gap: '24px', alignItems: 'center', height: '100%', position: 'relative' }}>
            
            {/* Category Dropdown */}
            <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center' }}>
              <button 
                onClick={() => setShowCatMenu(!showCatMenu)}
                className="btn category-dropdown-btn"
                style={{ height: '36px', fontSize: '13px', cursor: 'pointer' }}
              >
                <Tag size={14} style={{ color: 'var(--accent-primary)' }} />
                CATEGORIES
                <ChevronDown size={14} />
              </button>

              {showCatMenu && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  background: '#ffffff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0 0 var(--radius-md) var(--radius-md)',
                  zIndex: 2000,
                  minWidth: '220px',
                  boxShadow: 'var(--shadow-lg)',
                  marginTop: '6px',
                  overflow: 'hidden'
                }}>
                  <a 
                    href="#shop" 
                    onClick={handleHomeClick}
                    style={{
                      display: 'block',
                      padding: '10px 16px',
                      fontSize: '13px',
                      color: 'var(--text-primary)',
                      borderBottom: '1px solid var(--border-color)',
                      textAlign: 'left'
                    }}
                  >
                    All Categories
                  </a>
                  {categories.length === 0 ? (
                    <div style={{ padding: '10px 16px', fontSize: '13px', color: 'var(--text-muted)' }}>No categories found</div>
                  ) : (
                    categories.map((cat) => (
                      <a
                        key={cat.id}
                        href={`#cat-${cat.slug}`}
                        onClick={(e) => handleCategorySelect(e, cat.slug)}
                        style={{
                          display: 'block',
                          padding: '10px 16px',
                          fontSize: '13px',
                          color: 'var(--text-primary)',
                          borderBottom: '1px solid #f0f0f0',
                          textAlign: 'left'
                        }}
                      >
                        {cat.name}
                      </a>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Nav links */}
            <div style={{ display: 'flex', gap: '24px', alignItems: 'center', height: '100%' }}>
              <a href="#shop" onClick={handleHomeClick} style={navLinkStyle(currentTab === 'shop')}>Home</a>
              <a href="#shop" onClick={handleHomeClick} style={navLinkStyle(false)}>Shop</a>
              <a href="#shop" onClick={handleHomeClick} style={navLinkStyle(false)}>Categories</a>
              <a href="#shop" onClick={handleHomeClick} style={navLinkStyle(false)}>Contact</a>
            </div>

          </div>

          {/* Deal Badge */}
          <div className="deal-badge">
            <Tag size={13} />
            <span>Catalog</span>
          </div>

        </div>
      </div>

    </div>
  );
};

const navLinkStyle = (isActive) => ({
  fontSize: '14px',
  fontWeight: 600,
  color: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.85)',
  padding: '14px 0',
  display: 'inline-flex',
  alignItems: 'center',
  height: '100%',
  borderBottom: isActive ? '3px solid #ffffff' : '3px solid transparent',
  transition: 'all var(--transition-fast)',
});

export default Navbar;
