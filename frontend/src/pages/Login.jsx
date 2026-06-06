import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LogIn } from 'lucide-react';

const Login = ({ setTab }) => {
  const { loginUser, triggerAlert } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      triggerAlert('Please enter all fields.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/users/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();
      if (response.status === 200) {
        loginUser(data.access, data.refresh);
        setTab('shop');
      } else {
        triggerAlert(data.error || 'Invalid username or password.', 'error');
      }
    } catch (err) {
      triggerAlert('Connection to Auth service failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', padding: '20px 0' }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '40px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ 
            background: 'var(--accent-gradient)', 
            width: '48px', 
            height: '48px', 
            borderRadius: 'var(--radius-md)', 
            display: 'inline-flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            marginBottom: '16px',
            boxShadow: '0 8px 16px rgba(124, 58, 237, 0.2)'
          }}>
            <LogIn size={24} style={{ color: '#fff' }} />
          </div>
          <h2 style={{ fontSize: '28px', marginBottom: '8px' }}>Welcome Back</h2>
          <p className="text-secondary" style={{ fontSize: '15px' }}>Sign in to continue to T-Ecommerce</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="Enter username" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label">Password</label>
            <input 
              type="password" 
              className="form-control" 
              placeholder="••••••••" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '14px', borderRadius: 'var(--radius-md)', fontSize: '16px' }}
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Don't have an account?{' '}
          <a 
            href="#register" 
            onClick={(e) => { e.preventDefault(); setTab('register'); }}
            style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
          >
            Register here
          </a>
        </div>
      </div>
    </div>
  );
};

export default Login;
