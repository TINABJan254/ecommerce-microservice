import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Alert from './components/Alert';
import Login from './pages/Login';
import Register from './pages/Register';
import Shop from './pages/Shop';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import AdminPanel from './pages/AdminPanel';
import StaffPanel from './pages/StaffPanel';

const AppContent = () => {
  const [tab, setTab] = useState('shop');
  const { user } = useApp();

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
          return <StaffPanel />;
        }
        setTab('shop');
        return <Shop />;
      case 'admin':
        // Guard: only admin can access admin panel
        if (user?.role === 'ADMIN') {
          return <AdminPanel />;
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
      <Navbar currentTab={tab} setTab={setTab} />
      
      <main style={{ flex: 1, paddingBottom: '40px' }}>
        {renderContent()}
      </main>

      {/* Footer */}
      <footer style={{ 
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
      </footer>

      {/* Global alert toast notification overlay */}
      <Alert />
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
