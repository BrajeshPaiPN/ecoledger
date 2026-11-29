import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../services/api';
import { LogOut, User, Database, Activity, Layers } from 'lucide-react';

export default function Navbar({ title }) {
  const { user, logout } = useAuth();
  const [health, setHealth] = useState(null);

  useEffect(() => {
    let active = true;
    healthAPI
      .get()
      .then((res) => {
        if (active && res.data) setHealth(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isLiveMySQL = health?.mysqlMode === 'LIVE_MYSQL_8.0';
  const isLiveMongo = health?.mongoMode === 'LIVE_MONGODB_ATLAS';
  const isLivePoly = health?.blockchainMode === 'LIVE_POLYGON_AMOY';

  return (
    <header className="header">
      <div className="header-title">
        <h2>{title || 'Dashboard'}</h2>
      </div>

      <div className="header-right">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            title={health?.mysqlMode || 'Relational Store'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.73rem',
              fontWeight: 600,
              color: isLiveMySQL ? '#047857' : '#1E3E62',
              background: isLiveMySQL ? '#ECFDF5' : '#EFF6FF',
              padding: '4px 9px',
              borderRadius: '12px',
            }}
          >
            <Database size={13} />
            <span>{isLiveMySQL ? 'MySQL 8.0 Live' : 'BCNF Relational'}</span>
          </div>

          <div
            title={health?.mongoMode || 'Document Store'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.73rem',
              fontWeight: 600,
              color: isLiveMongo ? '#047857' : '#6D28D9',
              background: isLiveMongo ? '#ECFDF5' : '#F3E8FF',
              padding: '4px 9px',
              borderRadius: '12px',
            }}
          >
            <Layers size={13} />
            <span>{isLiveMongo ? 'MongoDB Atlas' : 'Document Store'}</span>
          </div>

          <div
            title={health?.blockchainNetwork || 'Polygon Amoy'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.73rem',
              fontWeight: 600,
              color: '#047857',
              background: '#ECFDF5',
              padding: '4px 9px',
              borderRadius: '12px',
            }}
          >
            <Activity size={13} />
            <span>{isLivePoly ? 'Polygon Amoy Live' : 'Polygon Ledger'}</span>
          </div>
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
