import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, ShieldCheck, Activity } from 'lucide-react';

export default function Navbar({ title }) {
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <div className="header-title">
        <h2>{title || 'Dashboard'}</h2>
      </div>

      <div className="header-right">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#047857', background: '#ECFDF5', padding: '4px 10px', borderRadius: '12px' }}>
          <Activity size={14} />
          <span>Polygon Amoy: Connected</span>
        </div>

        {user && (
          <div className="user-badge">
            <User size={14} className="text-gray-600" />
            <span>{user.full_name}</span>
            <span
              style={{
                fontSize: '0.7rem',
                padding: '2px 6px',
                borderRadius: '8px',
                background: user.role === 'ADMIN' ? '#DC2626' : user.role === 'TECHNICIAN' ? '#2563EB' : '#4B5563',
                color: '#FFFFFF',
              }}
            >
              {user.role}
            </span>
          </div>
        )}

        <button
          onClick={logout}
          className="btn btn-secondary btn-sm"
          title="Sign Out"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <LogOut size={14} />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
}
