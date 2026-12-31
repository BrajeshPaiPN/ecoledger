import React, { useState, useEffect, useCallback } from 'react';
import { certificateAPI, blockchainAPI } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  QrCode,
  ShieldCheck,
  FileText,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Copy,
  ArrowLeft,
  Sun,
  Moon,
  Search,
  AlertTriangle,
  Recycle,
} from 'lucide-react';

function parseQrOrTextInput(rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return { query: '', hash: '' };

  // Support pasted verification URLs (?cert=...&device=...&hash=...)
  if (/^https?:\/\//i.test(text) || text.startsWith('/verify')) {
    try {
      const url = new URL(text.startsWith('/') ? `http://localhost${text}` : text);
      const cert = url.searchParams.get('cert') || '';
      const device = url.searchParams.get('device') || '';
      const hash = url.searchParams.get('hash') || '';
      return { query: cert || device, hash };
    } catch {
      // fall through
    }
  }

  // Support legacy JSON QR payloads ({ certNum, deviceId, hash })
  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text);
      return {
        query: parsed.certNum || parsed.certificateNumber || parsed.deviceId || '',
        hash: parsed.hash || parsed.certificateHash || '',
      };
    } catch {
      // fall through
    }
  }

  return { query: text, hash: '' };
}

export default function PublicVerify({ isAuthenticated, onExitVerify }) {
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();

  const [chainStatus, setChainStatus] = useState(null);
  const [lookupInput, setLookupInput] = useState('');
  const [candidateHash, setCandidateHash] = useState('');
  const [loading, setLoading] = useState(false);
  const [auditData, setAuditData] = useState(null);
  const [assetPreview, setAssetPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const runPublicAudit = useCallback(async (rawQuery, explicitHash = '') => {
    const parsed = parseQrOrTextInput(rawQuery);
    const targetQuery = parsed.query || String(rawQuery || '').trim();
    const targetHash = String(explicitHash || parsed.hash || '').trim();

    if (!targetQuery) {
      setErrorMsg('Enter a Device ID (DEV-...), Certificate Reference (CERT-...), or paste QR payload.');
      return;
    }

    setLookupInput(targetQuery);
    if (parsed.hash && !explicitHash) {
      setCandidateHash(parsed.hash);
    }

    setLoading(true);
    setErrorMsg('');
    setAuditData(null);
    setAssetPreview(null);

    try {
      const res = await certificateAPI.publicAudit(targetQuery, targetHash || undefined);
      if (res.data?.success) {
        setAuditData(res.data);
        if (!targetHash && res.data.certificate?.certificate_hash) {
          setCandidateHash(res.data.certificate.certificate_hash);
        }
        const nextUrl = `/verify?cert=${encodeURIComponent(res.data.certificate.certificate_number)}&device=${encodeURIComponent(res.data.certificate.device_id)}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch (err) {
      const resp = err.response?.data;
      setErrorMsg(resp?.error || err.message || 'Verification failed.');
      if (resp?.assetPreview) {
        setAssetPreview(resp.assetPreview);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    blockchainAPI.getStatus().then((r) => setChainStatus(r.data)).catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const cert = params.get('cert') || '';
    const device = params.get('device') || '';
    const hash = params.get('hash') || '';

    const initialQuery = cert || device;
    if (initialQuery) {
      setLookupInput(initialQuery);
      if (hash) setCandidateHash(hash);
      runPublicAudit(initialQuery, hash);
    }
  }, [runPublicAudit]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runPublicAudit(lookupInput, candidateHash);
  };

  const handleTamperTest = () => {
    if (!lookupInput.trim()) {
      toast.error('Look up a certificate first before running tamper test.');
      return;
    }
    const fakeHash = '0x' + 'f'.repeat(64);
    setCandidateHash(fakeHash);
    runPublicAudit(lookupInput, fakeHash);
  };

  const copyText = (label, val) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  const cert = auditData?.certificate;
  const verification = auditData?.verification;
  const shareUrl = cert
    ? `${window.location.origin}/verify?cert=${encodeURIComponent(cert.certificate_number)}&device=${encodeURIComponent(cert.device_id)}&hash=${encodeURIComponent(cert.certificate_hash)}`
    : '';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-canvas)', color: 'var(--text-main)', padding: '24px 20px 56px' }}>
      <div style={{ maxWidth: '940px', margin: '0 auto' }}>
        {/* Top Public Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="brand-emblem" style={{ width: '40px', height: '40px', borderRadius: '11px' }}>
              <Recycle size={20} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.02em' }}>EcoLedger</span>
                <span className="badge badge-repaired" style={{ fontSize: '0.68rem' }}>
                  <QrCode size={11} />
                  Public Audit Portal
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                No sign-in required • Live Smart Contract Proof Verification
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle color theme"
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <button type="button" onClick={onExitVerify} className="btn btn-secondary btn-sm">
              <ArrowLeft size={14} />
              <span>{isAuthenticated ? 'Back to Workspace' : 'Sign In'}</span>
            </button>
          </div>
        </div>

        {/* Live Contract Telemetry */}
        {chainStatus && (
          <div
            className="card"
            style={{
              padding: '13px 18px',
              marginBottom: '20px',
              background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.1), var(--surface))',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              fontSize: '0.8rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span className="live-dot pulse" style={{ background: chainStatus.connected ? '#10B981' : '#EF4444' }} />
              <strong>Registry Contract:</strong>
              <span className="code-hash">{chainStatus.contractAddress || 'Not Configured'}</span>
            </div>
            <div className="tabular-nums">
              <strong>{chainStatus.networkName}</strong> ({chainStatus.chainId}) • Block <strong>#{chainStatus.currentBlockNumber ?? '—'}</strong>
            </div>
          </div>
        )}

        {/* Search / QR Paste Card */}
        <div className="card" style={{ padding: '24px', marginBottom: '20px' }}>
          <div style={{ marginBottom: '16px' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', fontWeight: 400, marginBottom: '4px', letterSpacing: '-0.02em' }}>
              Verify Disposal Certificate &amp; QR Code
            </h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Scan a device or PDF QR code, enter a Certificate Number (<code>CERT-...</code>) or Device ID (<code>DEV-...</code>), or paste scanned QR content below.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="grid-cols-2" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label>Certificate Reference, Device ID, or QR Payload *</label>
                <div style={{ position: 'relative' }}>
                  <Search size={15} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                  <input
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="CERT-2026-0006-... or DEV-2026-0006"
                    style={{ paddingLeft: '36px', fontFamily: 'var(--font-mono)' }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Candidate SHA-256 Hash (optional override)</label>
                <input
                  type="text"
                  value={candidateHash}
                  onChange={(e) => setCandidateHash(e.target.value)}
                  placeholder="Leave blank to verify anchored record hash"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => runPublicAudit('DEV-2026-0006', '')}
                  className="btn btn-secondary btn-sm"
                >
                  Try Sample Disposed Asset (DEV-2026-0006)
                </button>
                <button
                  type="button"
                  onClick={handleTamperTest}
                  className="btn btn-secondary btn-sm"
                  style={{ color: '#DC2626' }}
                >
                  Simulate Tampered Hash
                </button>
              </div>

              <button type="submit" className="btn btn-primary" disabled={loading}>
                <ShieldCheck size={16} />
                <span>{loading ? 'Verifying On-Chain…' : 'Verify On-Chain'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Error / Active Asset Preview */}
        {errorMsg && (
          <div className="card" style={{ padding: '18px 20px', border: '1px solid rgba(245, 158, 11, 0.35)', background: 'rgba(245, 158, 11, 0.08)' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <AlertTriangle size={20} color="#D97706" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: '4px' }}>{errorMsg}</div>
                {assetPreview && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', marginTop: '10px', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    <div><strong>Asset:</strong> {assetPreview.brand} {assetPreview.model}</div>
                    <div><strong>Category:</strong> {assetPreview.category}</div>
                    <div><strong>Department:</strong> {assetPreview.department}</div>
                    <div><strong>Lifecycle Status:</strong> {assetPreview.current_status}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Verification Proof Card */}
        {cert && verification && (
          <div className="card" style={{ padding: '24px' }}>
            <div
              style={{
                padding: '16px 18px',
                borderRadius: '12px',
                marginBottom: '20px',
                background: verification.isValid
                  ? '#ECFDF5'
                  : verification.chainUnavailable
                    ? '#FFFBEB'
                    : '#FEF2F2',
                border: `1px solid ${
                  verification.isValid
                    ? '#A7F3D0'
                    : verification.chainUnavailable
                      ? '#FDE68A'
                      : '#FECACA'
                }`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {verification.isValid ? (
                  <CheckCircle2 size={24} color="#059669" />
                ) : verification.chainUnavailable ? (
                  <AlertTriangle size={24} color="#D97706" />
                ) : (
                  <XCircle size={24} color="#DC2626" />
                )}
                <div>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: '1rem',
                      color: verification.isValid
                        ? '#065F46'
                        : verification.chainUnavailable
                          ? '#92400E'
                          : '#991B1B',
                    }}
                  >
                    {verification.isValid
                      ? 'VERIFIED & AUTHENTIC — MATCHES LIVE SMART CONTRACT'
                      : verification.chainUnavailable
                        ? 'OFF-CHAIN RECORD FOUND — EVM NODE DISCONNECTED'
                        : verification.isRevoked
                          ? 'CERTIFICATE REVOKED ON-CHAIN'
                          : 'TAMPER DETECTED: HASH MISMATCH'}
                  </div>
                  <div
                    style={{
                      fontSize: '0.8rem',
                      color: verification.isValid
                        ? '#047857'
                        : verification.chainUnavailable
                          ? '#B45309'
                          : '#B91C1C',
                    }}
                  >
                    {verification.details}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => copyText('Public verification link', shareUrl)}
                  className="btn btn-secondary btn-sm"
                >
                  <Copy size={13} />
                  <span>Copy Proof Link</span>
                </button>
                <a
                  href={cert.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <FileText size={13} />
                  <span>Download PDF</span>
                </a>
                {verification.explorerTxUrl && (
                  <a
                    href={verification.explorerTxUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <span>PolygonScan</span>
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>
            </div>

            {/* Asset & Disposal Provenance */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '18px', fontSize: '0.84rem' }}>
              <div><strong style={{ color: 'var(--text-muted)' }}>Certificate Ref:</strong><br /><span className="code-hash">{cert.certificate_number}</span></div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Device ID:</strong><br /><span className="code-hash">{cert.device_id}</span></div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Equipment:</strong><br />{cert.brand} {cert.model} ({cert.category})</div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Serial Number:</strong><br /><span className="code-hash">{cert.serial_number}</span></div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Department:</strong><br />{cert.department}</div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Recycler &amp; License:</strong><br />{cert.recycler_name} ({cert.recycler_license})</div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Disposal Method:</strong><br />{cert.method}</div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Disposal Date:</strong><br />{cert.disposal_date}</div>
            </div>

            {/* Cryptographic Details */}
            <div style={{ display: 'grid', gap: '8px', fontSize: '0.8rem' }}>
              <div style={{ background: 'var(--bg-canvas)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Candidate SHA-256 Hash</div>
                <div style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all', color: verification.isValid ? '#059669' : '#DC2626', fontWeight: 600 }}>
                  {verification.candidateHash}
                </div>
              </div>

              {verification.recordedHash && (
                <div style={{ background: 'var(--bg-canvas)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>On-Chain Recorded SHA-256 Hash</div>
                  <div style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all', fontWeight: 600 }}>
                    {verification.recordedHash}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginTop: '6px', color: 'var(--text-muted)' }}>
                <span><strong>Status:</strong> {verification.status}</span>
                <span><strong>Block #:</strong> {verification.blockNumber ?? cert.block_number ?? '—'}</span>
                <span><strong>Network:</strong> {verification.network} ({verification.chainId})</span>
                {verification.timestamp && (
                  <span><strong>On-Chain Time:</strong> {new Date(verification.timestamp * 1000).toLocaleString()}</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
