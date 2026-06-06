import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { UserPlus } from 'lucide-react';

const Register = ({ setTab }) => {
  const { triggerAlert } = useApp();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !email || !password || !fullName || !phoneNumber || !address) {
      triggerAlert('Please fill in all fields.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/users/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          phone_number: phoneNumber,
          full_name: fullName,
          address,
          password,
          role
        }),
      });

      const data = await response.json();
      if (response.status === 201) {
        triggerAlert('Registration successful! Please login.', 'success');
        setTab('login');
      } else {
        triggerAlert(data.error || 'Registration failed.', 'error');
      }
    } catch (err) {
      triggerAlert('Connection to Auth service failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh', padding: '40px 0' }}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '540px', padding: '40px' }}>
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
            <UserPlus size={24} style={{ color: '#fff' }} />
          </div>
          <h2 style={{ fontSize: '28px', marginBottom: '8px' }}>Create Account</h2>
          <p className="text-secondary" style={{ fontSize: '15px' }}>Join us and experience modern shopping</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid-cols-2">
            <div className="form-group">
              <label className="form-label">Username</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="johndoe" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="John Doe" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input 
                type="email" 
                className="form-control" 
                placeholder="john@example.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="0912345678" 
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="123 Shopping St, NY" 
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="grid-cols-2">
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

            <div className="form-group" style={{ marginBottom: '28px' }}>
              <label className="form-label">Role</label>
              <select 
                className="form-control"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={loading}
                style={{ padding: '11px 16px' }}
              >
                <option value="CUSTOMER">Customer</option>
                <option value="STAFF">Staff</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '14px', borderRadius: 'var(--radius-md)', fontSize: '16px' }}
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <a 
            href="#login" 
            onClick={(e) => { e.preventDefault(); setTab('login'); }}
            style={{ color: 'var(--accent-primary)', fontWeight: 600 }}
          >
            Login here
          </a>
        </div>
      </div>
    </div>
  );
};

export default Register;
