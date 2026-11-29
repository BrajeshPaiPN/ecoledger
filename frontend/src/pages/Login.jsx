import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Recycle, Shield, Wrench, Eye, ArrowRight, AlertCircle, Database, Layers, ShieldCheck } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (user, pass) => {
    setUsername(user);
    setPassword(pass);
    setError('');
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at top right, #065F46 0%, #0B192C 45%, #07111F 100%)',
        padding: '20px',
      }}
    >
      <div style={{ maxWidth: '460px', width: '100%', background: '#FFFFFF', borderRadius: '18px', padding: '36px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ width: '56px', height: '56px', background: 'linear-gradient(135deg, #10B981, #047857)', borderRadius: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', boxShadow: '0 10px 15px -3px rgba(5, 150, 105, 0.35)' }}>
            <Recycle size={32} color="#FFFFFF" />
          </div>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>EcoLedger</h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B', marginTop: '4px' }}>Smart E-Waste Lifecycle &amp; Disposal Management System</p>
          <div style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 600, background: '#F1F5F9', color: '#475569', padding: '3px 10px', borderRadius: '12px', marginTop: '8px' }}>
            RV College of Engineering® • Dept of CSE (DBMS)
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '12px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.69rem', fontWeight: 700, background: '#EFF6FF', color: '#1E3E62', padding: '3px 8px', borderRadius: '10px' }}>
              <Database size={11} /> MySQL 8.0 BCNF
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.69rem', fontWeight: 700, background: '#F3E8FF', color: '#6D28D9', padding: '3px 8px', borderRadius: '10px' }}>
              <Layers size={11} /> MongoDB Docs
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.69rem', fontWeight: 700, background: '#ECFDF5', color: '#047857', padding: '3px 8px', borderRadius: '10px' }}>
              <ShieldCheck size={11} /> Polygon Anchored
            </span>
          </div>
        </div>

        {error && (
          <div style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#B91C1C', padding: '10px 14px', borderRadius: '8px', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '18px' }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username or Institutional Email</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. admin or brajesh"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '0.94rem', marginTop: '8px' }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : 'Sign In to EcoLedger'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        <div style={{ marginTop: '24px', borderTop: '1px solid #E2E8F0', paddingTop: '18px' }}>
          <p style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px', textAlign: 'center' }}>
            Quick Demo Role Switcher
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleQuickLogin('admin', 'admin123')}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                padding: '8px',
                borderColor: username === 'admin' ? '#DC2626' : undefined,
                background: username === 'admin' ? '#FEF2F2' : undefined,
              }}
            >
              <Shield size={14} color="#DC2626" />
              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>ADMIN</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('brajesh', 'tech123')}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                padding: '8px',
                borderColor: username === 'brajesh' ? '#2563EB' : undefined,
                background: username === 'brajesh' ? '#EFF6FF' : undefined,
              }}
            >
              <Wrench size={14} color="#2563EB" />
              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>TECHNICIAN</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('hod_cse', 'viewer123')}
              className="btn btn-secondary btn-sm"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                padding: '8px',
                borderColor: username === 'hod_cse' ? '#059669' : undefined,
                background: username === 'hod_cse' ? '#ECFDF5' : undefined,
              }}
            >
              <Eye size={14} color="#475569" />
              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>VIEWER</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
