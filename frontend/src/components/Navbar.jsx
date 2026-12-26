import React, { useState, useEffect, useRef } from 'react';
import { useWallet } from '../context/WalletContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { healthAPI, blockchainAPI } from '../services/api';
import {
  Search,
  Wallet,
  Menu,
  Database,
  Layers,
  Activity,
  ExternalLink,
  Copy,
  Sun,
  Moon,
} from 'lucide-react';

export default function Navbar({ title, section, onOpenMenu, onOpenCommand }) {
  const toast = useToast();
  const { isDark, toggleTheme } = useTheme();
  const {
    hasMetaMask,
    account,
    balancePol,
    chainId: walletChainId,
    connecting,
    connectWallet,
    switchToPolygonAmoy,
    switchToLocalEvm,
  } = useWallet();
  const [health, setHealth] = useState(null);
  const [chainInfo, setChainInfo] = useState(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    let active = true;
    healthAPI
      .get()
      .then((res) => {
        if (active && res.data) setHealth(res.data);
      })
      .catch(() => {});
    blockchainAPI
      .getStatus()
      .then((res) => {
        if (active && res.data) setChainInfo(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const onClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [popoverOpen]);

  const isLiveMySQL = health?.mysqlMode === 'LIVE_MYSQL_8.0';
  const isLiveMongo = health?.mongoMode === 'LIVE_MONGODB_ATLAS';
  const isAmoy = health?.blockchainMode === 'LIVE_POLYGON_AMOY';
  const isLocalEvm = health?.blockchainMode === 'LOCAL_POLYGON_EVM';
  const isChainConnected = Boolean(health?.blockchainConnected);
  const backendChainId = health?.chainId;
  const chainMismatch = Boolean(account && backendChainId && walletChainId && walletChainId !== backendChainId);

  const copyContract = () => {
    if (!health?.contractAddress) return;
    navigator.clipboard.writeText(health.contractAddress);
    toast.success('Contract address copied to clipboard');
  };

  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="header-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>
        <div className="header-title">
          {section && <div className="header-breadcrumb">{section}</div>}
          <h2>{title || 'Dashboard'}</h2>
        </div>
      </div>

      <div className="header-right" ref={popoverRef}>
        <button
          type="button"
          className="cmd-trigger-btn"
          onClick={onOpenCommand}
          title="Quick Search (Ctrl+K)"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Search size={14} />
            <span className="cmd-trigger-text">Search devices &amp; pages…</span>
          </span>
          <span className="kbd-badge">Ctrl K</span>
        </button>

        {/* Compact Live Multi-Store Status Pill + Popover */}
        <button
          type="button"
          className={`status-pill-btn ${isChainConnected ? 'online' : 'offline'}`}
          onClick={() => setPopoverOpen((v) => !v)}
          title="Inspect live infrastructure status"
        >
          <span
            className={`live-dot ${isChainConnected ? 'pulse' : ''}`}
            style={{ background: isChainConnected ? '#10B981' : '#EF4444' }}
          />
          <span>
            {isAmoy
              ? 'Polygon Amoy Live'
              : isLocalEvm
                ? 'Real EVM Node'
                : 'EVM Offline'}
          </span>
        </button>

        {/* Theme Switcher (Alabaster Light <-> Carbon Obsidian Dark) */}
        <button
          type="button"
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={isDark ? 'Switch to Alabaster Light mode' : 'Switch to Carbon Obsidian Dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {popoverOpen && (
          <div className="status-popover">
            <div
              style={{
                fontSize: '0.67rem',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--text-muted)',
                marginBottom: '12px',
              }}
            >
              Live Infrastructure Status
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  <Database size={14} color="#2563EB" /> Relational Engine
                </span>
                <span style={{ fontWeight: 700, color: isLiveMySQL ? '#10B981' : 'var(--text-main)' }}>
                  {isLiveMySQL ? 'MySQL 8.0 Live' : 'BCNF Fallback'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  <Layers size={14} color="#7C3AED" /> Document Store
                </span>
                <span style={{ fontWeight: 700, color: isLiveMongo ? '#10B981' : '#8B5CF6' }}>
                  {isLiveMongo ? 'MongoDB Atlas' : 'Local Docs'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  <Activity size={14} color="#10B981" /> Blockchain
                </span>
                <span style={{ fontWeight: 700, color: isChainConnected ? '#10B981' : '#EF4444' }}>
                  {health?.blockchainNetwork || 'Disconnected'} ({health?.chainId ?? '—'})
                </span>
              </div>

              {chainInfo?.currentBlockNumber != null && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Latest Block</span>
                  <span className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-main)' }}>
                    #{chainInfo.currentBlockNumber.toLocaleString()}
                  </span>
                </div>
              )}

              {health?.contractAddress && (
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '10px' }}>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '5px' }}>
                    Registry Contract Address
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="code-hash" style={{ flex: 1, fontSize: '0.7rem' }}>
                      {health.contractAddress.slice(0, 14)}…{health.contractAddress.slice(-10)}
                    </span>
                    <button type="button" onClick={copyContract} className="btn-icon" title="Copy address">
                      <Copy size={13} />
                    </button>
                  </div>
                </div>
              )}

              {chainInfo?.explorerContractUrl && (
                <a
                  href={chainInfo.explorerContractUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', marginTop: '4px' }}
                >
                  <span>View Contract on PolygonScan</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        )}

        {/* MetaMask Wallet Controls */}
        {account ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div
              className="wallet-pill"
              title={`Connected Wallet: ${account} (Chain ${walletChainId})`}
            >
              <Wallet size={13} color="#EA580C" />
              <span>{account.slice(0, 6)}…{account.slice(-4)}</span>
              {balancePol !== null && (
                <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>{balancePol} POL</span>
              )}
            </div>
            {chainMismatch && (
              <button
                type="button"
                onClick={backendChainId === 80002 ? switchToPolygonAmoy : switchToLocalEvm}
                className="btn btn-sm"
                style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', fontSize: '0.72rem' }}
              >
                Switch {backendChainId}
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={connectWallet}
            disabled={connecting}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '999px' }}
            title={hasMetaMask ? 'Connect MetaMask Browser Wallet' : 'Install MetaMask to sign from browser'}
          >
            <Wallet size={14} color="#EA580C" />
            <span>{connecting ? 'Connecting…' : hasMetaMask ? 'Connect Wallet' : 'MetaMask'}</span>
          </button>
        )}
      </div>
    </header>
  );
}
