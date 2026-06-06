import React from 'react';
import { useApp } from '../context/AppContext';
import { ShoppingCart, LogOut, LayoutDashboard, ShoppingBag, Shield, User, HelpCircle } from 'lucide-react';

const Navbar = ({ currentTab, setTab }) => {
  const { user, cart, logoutUser } = useApp();

  const cartCount = cart.items ? cart.items.reduce((acc, item) => acc + item.quantity, 0) : 0;

  const handleTabChange = (e, tab) => {
    e.preventDefault();
    setTab(tab);
  };

  const renderNavLinks = () => {
    if (!user) {
      return (
        <>
          <a 
            href="#shop" 
            onClick={(e) => handleTabChange(e, 'shop')}
            className={currentTab === 'shop' ? 'active' : ''}
            style={navLinkStyle(currentTab === 'shop')}
          >
            Shop
          </a>
          <div style={{ display: 'flex', gap: '12px', marginLeft: '12px' }}>
            <button 
              className="btn btn-secondary" 
              onClick={() => setTab('login')}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              Login
            </button>
            <button 
              className="btn btn-primary" 
              onClick={() => setTab('register')}
              style={{ padding: '8px 16px', fontSize: '14px' }}
            >
              Sign Up
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <a 
          href="#shop" 
          onClick={(e) => handleTabChange(e, 'shop')}
          style={navLinkStyle(currentTab === 'shop')}
        >
          Shop
        </a>

        {user.role === 'CUSTOMER' && (
          <>
            <a 
              href="#orders" 
              onClick={(e) => handleTabChange(e, 'orders')}
              style={navLinkStyle(currentTab === 'orders')}
            >
              Orders
            </a>
            <a 
              href="#cart" 
              onClick={(e) => handleTabChange(e, 'cart')}
              style={{
                ...navLinkStyle(currentTab === 'cart'),
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                position: 'relative'
              }}
            >
              <ShoppingCart size={18} />
              Cart
              {cartCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '-12px',
                  background: 'var(--accent-primary)',
                  color: '#ffffff',
                  fontSize: '10px',
                  fontWeight: 700,
                  borderRadius: '50%',
                  width: '18px',
                  height: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 10px rgba(124, 58, 237, 0.4)'
                }}>
                  {cartCount}
                </span>
              )}
            </a>
          </>
        )}

        {user.role === 'STAFF' && (
          <a 
            href="#staff" 
            onClick={(e) => handleTabChange(e, 'staff')}
            style={{ ...navLinkStyle(currentTab === 'staff'), display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <LayoutDashboard size={18} />
            Staff Panel
          </a>
        )}

        {user.role === 'ADMIN' && (
          <a 
            href="#admin" 
            onClick={(e) => handleTabChange(e, 'admin')}
            style={{ ...navLinkStyle(currentTab === 'admin'), display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Shield size={18} />
            Admin Panel
          </a>
        )}

        {/* User profile bubble and logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginLeft: '12px', paddingLeft: '16px', borderLeft: '1px solid var(--border-color)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>@{user.username}</span>
            <span style={{ 
              fontSize: '10px', 
              fontWeight: 700, 
              color: user.role === 'ADMIN' ? 'var(--error)' : user.role === 'STAFF' ? 'var(--warning)' : 'var(--success)',
              background: user.role === 'ADMIN' ? 'var(--error-bg)' : user.role === 'STAFF' ? 'var(--warning-bg)' : 'var(--success-bg)',
              padding: '2px 6px',
              borderRadius: '4px',
              marginTop: '2px',
              textTransform: 'uppercase'
            }}>
              {user.role}
            </span>
          </div>

          <button 
            className="btn btn-secondary" 
            onClick={logoutUser}
            style={{ 
              padding: '8px', 
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--border-color)'
            }}
            title="Log Out"
          >
            <LogOut size={16} style={{ color: 'var(--error)' }} />
          </button>
        </div>
      </>
    );
  };

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      background: 'rgba(9, 9, 11, 0.8)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border-color)',
      padding: '16px 0',
      marginBottom: '32px'
    }}>
      <div className="container flex-between">
        <a 
          href="#shop" 
          onClick={(e) => handleTabChange(e, 'shop')}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            fontSize: '20px',
            fontWeight: 700,
            letterSpacing: '-0.03em'
          }}
        >
          <ShoppingBag size={24} style={{ color: 'var(--accent-primary)' }} />
          <span>T-ECOMMERCE</span>
          <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-muted)' }}>microservices</span>
        </a>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {renderNavLinks()}
        </nav>
      </div>
    </header>
  );
};

const navLinkStyle = (isActive) => ({
  fontSize: '15px',
  fontWeight: 500,
  color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
  padding: '6px 0',
  borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent',
  transition: 'all var(--transition-fast)',
});

export default Navbar;
