import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  Recycle,
  Shield,
  Wrench,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Database,
  ShieldCheck,
  Leaf,
  User,
  Lock,
  Sun,
  Moon,
  QrCode,
} from 'lucide-react';

export default function Login({ onOpenPublicVerify }) {
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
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

  const roles = [
    { u: 'admin', p: 'admin123', label: 'Admin', role: 'ADMIN', Icon: Shield },
    { u: 'brajesh', p: 'tech123', label: 'Technician', role: 'TECHNICIAN', Icon: Wrench },
    { u: 'hod_cse', p: 'viewer123', label: 'Auditor', role: 'VIEWER', Icon: Eye },
  ];

  return (
    <div className="login-shell">
      {/* Left Editorial Botanical Canvas */}
      <div className="login-hero">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '52px' }}>
            <div className="brand-emblem" style={{ width: '42px', height: '42px', borderRadius: '12px' }}>
              <Recycle size={22} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.025em', color: '#FFFFFF' }}>
                EcoLedger
              </div>
              <div style={{ fontSize: '0.67rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.06em', textTransform: 'uppercase', color: '#94B8A9' }}>
                RV College of Engineering® · Dept. of CSE
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              background: 'rgba(16, 185, 129, 0.14)',
              border: '1px solid rgba(52, 211, 153, 0.3)',
              color: '#6EE7B7',
              padding: '5px 12px',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              marginBottom: '20px',
            }}
          >
            <span className="live-dot pulse" style={{ background: '#34D399' }} />
            <span>Polygon Amoy Testnet · Chain 80002</span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '3.6rem',
              fontWeight: 400,
              lineHeight: 1.03,
              letterSpacing: '-0.02em',
              maxWidth: '540px',
              marginBottom: '18px',
              color: '#FFFFFF',
            }}
          >
            Circular e-waste intelligence,{' '}
            <em style={{ fontStyle: 'italic', color: '#6EE7B7' }}>verified on-chain.</em>
          </h1>

          <p style={{ fontSize: '0.96rem', color: '#C1D2CA', lineHeight: 1.65, maxWidth: '490px', marginBottom: '38px' }}>
            Institutional asset lifecycle governance uniting Boyce-Codd normalized relational integrity, flexible MongoDB diagnostics, and tamper-evident Polygon smart contract proofs.
          </p>

          {/* Bespoke Frosted Protocol Telemetry Card */}
          <div className="login-metric-card" style={{ maxWidth: '510px' }}>
            <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#94B8A9', marginBottom: '14px' }}>
              Live Stack Architecture
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.16)', color: '#6EE7B7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Database size={15} />
                </div>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFFFFF' }}>15 BCNF Tables</div>
                  <div style={{ fontSize: '0.73rem', color: '#94B8A9' }}>3 views &amp; SQL workbench</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.16)', color: '#6EE7B7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <ShieldCheck size={15} />
                </div>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFFFFF' }}>Real Smart Contract</div>
                  <div style={{ fontSize: '0.73rem', color: '#94B8A9' }}>SHA-256 &amp; MetaMask ready</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.16)', color: '#6EE7B7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Leaf size={15} />
                </div>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFFFFF' }}>CPCB 2022 &amp; UN</div>
                  <div style={{ fontSize: '0.73rem', color: '#94B8A9' }}>Urban-mining ESG metrics</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(52, 211, 153, 0.16)', color: '#6EE7B7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Recycle size={15} />
                </div>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFFFFF' }}>60 Seeded Assets</div>
                  <div style={{ fontSize: '0.73rem', color: '#94B8A9' }}>13 proofs on Amoy</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1, fontSize: '0.72rem', fontFamily: 'var(--font-mono)', color: '#7FA394', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <span>India E-Waste (Management) Rules, 2022</span>
          <span>DBMS Project · CD252IA</span>
        </div>
      </div>

      {/* Right Alabaster Sign-In Panel */}
      <div className="login-form-panel" style={{ position: 'relative' }}>
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          style={{ position: 'absolute', top: '24px', right: '24px' }}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <div className="login-card">
          <div style={{ marginBottom: '26px' }}>
            <div style={{ fontSize: '0.67rem', fontFamily: 'var(--font-mono)', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--primary-600)', marginBottom: '6px' }}>
              Workspace Access
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.15rem', fontWeight: 400, color: 'var(--text-main)', letterSpacing: '-0.02em', lineHeight: 1.08 }}>
              Sign in to <em>EcoLedger</em>
            </h2>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              Access e-waste governance, diagnostics, and on-chain proofs.
            </p>
          </div>

          {error && (
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                color: '#DC2626',
                padding: '10px 13px',
                borderRadius: '10px',
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '18px',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Username or Institutional Email</label>
              <div style={{ position: 'relative' }}>
                <User size={15} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or admin@ecoledger.rvce.edu.in"
                  style={{ paddingLeft: '36px' }}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ paddingLeft: '36px', paddingRight: '40px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="btn-icon"
                  style={{ position: 'absolute', right: '6px', top: '5px' }}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', fontSize: '0.89rem', marginTop: '6px', borderRadius: '10px' }}
              disabled={loading}
            >
              <span>{loading ? 'Authenticating…' : 'Sign In to Workspace'}</span>
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <div style={{ marginTop: '26px', paddingTop: '20px', borderTop: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.66rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '10px' }}>
              Quick Demo Role Switcher
            </div>

            <div className="role-pill-grid">
              {roles.map((r) => {
                const selected = username === r.u;
                const Icon = r.Icon;
                return (
                  <button
                    key={r.u}
                    type="button"
                    onClick={() => handleQuickLogin(r.u, r.p)}
                    className={`role-pill-btn ${selected ? 'active' : ''}`}
                  >
                    <Icon size={14} style={{ color: selected ? '#34D399' : 'var(--text-muted)' }} />
                    <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{r.label}</span>
                    <span style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', opacity: 0.7 }}>{r.u}</span>
                  </button>
                );
              })}
            </div>

            {onOpenPublicVerify && (
              <button
                type="button"
                onClick={onOpenPublicVerify}
                className="btn btn-secondary"
                style={{ width: '100%', marginTop: '14px', justifyContent: 'center', fontSize: '0.82rem' }}
              >
                <QrCode size={15} />
                <span>Verify Disposal Certificate (Public QR Portal)</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
