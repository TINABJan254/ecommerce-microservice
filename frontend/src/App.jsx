import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Alert from './components/Alert';
import ChatBot from './components/ChatBot';
import Login from './pages/Login';
import Register from './pages/Register';
import Shop from './pages/Shop';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import AdminPanel from './pages/AdminPanel';
import StaffPanel from './pages/StaffPanel';
import { LogOut, Store, Shield, ClipboardList } from 'lucide-react';

const RoleShell = ({ role, title, subtitle, setTab, children }) => {
  const { user, logoutUser } = useApp();
  const isAdmin = role === 'ADMIN';

  return (
    <div className={isAdmin ? 'role-shell role-shell-admin' : 'role-shell role-shell-staff'}>
      <aside className="role-sidebar">
        <button className="role-brand" onClick={() => setTab(isAdmin ? 'admin' : 'staff')}>
          {isAdmin ? <Shield size={20} /> : <ClipboardList size={20} />}
          <span>{isAdmin ? 'Admin Console' : 'Staff Workspace'}</span>
        </button>
        <div className="role-user-card">
          <span className="role-kicker">Signed in as</span>
          <strong>{user?.username || 'user'}</strong>
          <span>{user?.role}</span>
        </div>
        <nav className="role-nav">
          <button className="role-nav-item active" onClick={() => setTab(isAdmin ? 'admin' : 'staff')}>
            {isAdmin ? <Shield size={16} /> : <ClipboardList size={16} />}
            {isAdmin ? 'Management' : 'Inventory Intake'}
          </button>
          <button className="role-nav-item" onClick={() => setTab('shop')}>
            <Store size={16} />
            Customer Storefront
          </button>
        </nav>
        <button className="role-logout" onClick={logoutUser}>
          <LogOut size={16} />
          Logout
        </button>
      </aside>

      <div className="role-main">
        <header className="role-topbar">
          <div>
            <span className="role-kicker">{role}</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <button className="btn btn-secondary" onClick={() => setTab('shop')}>
            <Store size={16} />
            Open Store
          </button>
        </header>
        {children}
      </div>
    </div>
  );
};

const AppContent = () => {
  const [tab, setTab] = useState('shop');
  const { user } = useApp();

  const isBackOfficeTab = tab === 'admin' || tab === 'staff';

  const renderContent = () => {
    switch (tab) {
      case 'login':
        return <Login setTab={setTab} />;
      case 'register':
        return <Register setTab={setTab} />;
      case 'cart':
        // Guard: only customer can access cart
        if (user?.role === 'CUSTOMER') {
          return <Cart setTab={setTab} />;
        }
        setTab('shop');
        return <Shop />;
      case 'checkout':
        // Guard: only customer can access checkout
        if (user?.role === 'CUSTOMER') {
          return <Checkout setTab={setTab} />;
        }
        setTab('shop');
        return <Shop />;
      case 'orders':
        // Guard: only customer can access orders
        if (user?.role === 'CUSTOMER') {
          return <Orders />;
        }
        setTab('shop');
        return <Shop />;
      case 'staff':
        // Guard: only staff can access staff panel
        if (user?.role === 'STAFF') {
          return (
            <RoleShell
              role="STAFF"
              title="Inventory Intake"
              subtitle="Search existing products, register new catalog items, and prepare stock entries."
              setTab={setTab}
            >
              <StaffPanel />
            </RoleShell>
          );
        }
        setTab('shop');
        return <Shop />;
      case 'admin':
        // Guard: only admin can access admin panel
        if (user?.role === 'ADMIN') {
          return (
            <RoleShell
              role="ADMIN"
              title="Administration"
              subtitle="Manage users, catalog data, orders, shipping, reviews, and payments."
              setTab={setTab}
            >
              <AdminPanel />
            </RoleShell>
          );
        }
        setTab('shop');
        return <Shop />;
      case 'shop':
      default:
        return <Shop />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {!isBackOfficeTab && <Navbar currentTab={tab} setTab={setTab} />}
      
      <main style={{ flex: 1, paddingBottom: isBackOfficeTab ? 0 : '40px' }}>
        {renderContent()}
      </main>

      {/* Footer */}
      {!isBackOfficeTab && <footer style={{ 
        borderTop: '1px solid var(--border-color)', 
        padding: '24px 0', 
        textAlign: 'center',
        marginTop: 'auto',
        background: 'rgba(24, 24, 27, 0.3)',
        color: 'var(--text-muted)',
        fontSize: '14px'
      }}>
        <div className="container">
          &copy; {new Date().getFullYear()} T-Ecommerce Microservices System. All rights reserved.
        </div>
      </footer>}

      {/* Global alert toast notification overlay */}
      <Alert />

      {/* Chatbot widget – available on all pages */}
      <ChatBot />
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
