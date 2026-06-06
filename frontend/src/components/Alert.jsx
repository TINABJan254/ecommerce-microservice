import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';

const Alert = () => {
  const { alert } = useApp();
  if (!alert) return null;

  const getIcon = () => {
    switch (alert.type) {
      case 'success':
        return <CheckCircle2 className="alert-icon" style={{ color: 'var(--success)' }} />;
      case 'error':
        return <XCircle className="alert-icon" style={{ color: 'var(--error)' }} />;
      case 'warning':
        return <AlertTriangle className="alert-icon" style={{ color: 'var(--warning)' }} />;
      case 'info':
      default:
        return <Info className="alert-icon" style={{ color: 'var(--info)' }} />;
    }
  };

  const getBorderColor = () => {
    switch (alert.type) {
      case 'success': return 'var(--success)';
      case 'error': return 'var(--error)';
      case 'warning': return 'var(--warning)';
      case 'info':
      default: return 'var(--info)';
    }
  };

  return (
    <div 
      className="animate-fade-in"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '16px 20px',
        background: 'rgba(24, 24, 27, 0.9)',
        backdropFilter: 'blur(10px)',
        border: `1px solid ${getBorderColor()}`,
        borderRadius: 'var(--radius-md)',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)',
      }}
    >
      {getIcon()}
      <span style={{ fontSize: '15px', fontWeight: 500, color: 'var(--text-primary)' }}>
        {alert.message}
      </span>
    </div>
  );
};

export default Alert;
