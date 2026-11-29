import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Recycle, Shield, Wrench, Eye, ArrowRight, AlertCircle } from 'lucide-react';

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
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0B192C', padding: '20px' }}>
      <div style={{ maxWidth: '440px', width: '100%', background: '#FFFFFF', borderRadius: '16px', padding: '36px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ width: '56px', height: '56px', background: '#059669', borderRadius: '14px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px', boxShadow: '0 10px 15px -3px rgba(5, 150, 105, 0.3)' }}>
            <Recycle size={32} color="#FFFFFF" />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>EcoLedger</h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B', marginTop: '4px' }}>Smart E-Waste Lifecycle & Disposal System</p>
          <div style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 600, background: '#F1F5F9', color: '#475569', padding: '3px 10px', borderRadius: '12px', marginTop: '8px' }}>
            RV College of Engineering® • Dept of CSE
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

        <div style={{ marginTop: '28px', borderTop: '1px solid #E2E8F0', paddingTop: '18px' }}>
          <p style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px', textAlign: 'center' }}>
            Quick Demo Role Switcher
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleQuickLogin('admin', 'admin123')}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '8px' }}
            >
              <Shield size={14} color="#DC2626" />
              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>ADMIN</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('brajesh', 'tech123')}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '8px' }}
            >
              <Wrench size={14} color="#2563EB" />
              <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>TECHNICIAN</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickLogin('hod_cse', 'viewer123')}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', padding: '8px' }}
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
