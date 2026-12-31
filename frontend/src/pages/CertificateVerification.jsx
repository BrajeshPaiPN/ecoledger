import React, { useState, useEffect } from 'react';
import { certificateAPI, blockchainAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { TableSkeleton } from '../components/Skeleton';
import {
  ShieldCheck,
  FileSearch,
  FileText,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Ban,
  Copy,
  QrCode,
} from 'lucide-react';

export default function CertificateVerification() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const [certificates, setCertificates] = useState([]);
  const [chainStatus, setChainStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const [deviceId, setDeviceId] = useState('');
  const [certificateHash, setCertificateHash] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);

  useEffect(() => {
    fetchCertificates();
    blockchainAPI.getStatus().then((r) => setChainStatus(r.data)).catch(() => {});
  }, []);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const res = await certificateAPI.list();
      if (res.data.success) {
        setCertificates(res.data.certificates);
        if (res.data.certificates.length > 0 && !deviceId) {
          const first = res.data.certificates[0];
          setDeviceId(first.device_id);
          setCertificateHash(first.certificate_hash);
          setCertificateNumber(first.certificate_number);
        }
      }
    } catch (err) {
      toast.error('Failed to load certificates');
    } finally {
      setLoading(false);
    }
  };

  const copyText = (label, val) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    setVerifying(true);
    setVerificationResult(null);
    try {
      const res = await certificateAPI.verify({
        deviceId,
        certificateHash,
        certificateNumber,
      });
      if (res.data.success) {
        setVerificationResult(res.data.verification);
        if (res.data.verification.isValid) toast.success('Certificate verified on-chain!');
        else toast.error(res.data.verification.isRevoked ? 'Certificate is revoked on-chain' : 'Hash mismatch detected!');
        fetchCertificates();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Verification call failed');
    } finally {
      setVerifying(false);
    }
  };

  const handleTamperTest = () => {
    const fakeHash = '0x' + 'f'.repeat(64);
    setCertificateHash(fakeHash);
    setVerificationResult(null);
    toast.info('Hash altered — click Verify Certificate On-Chain to test tamper detection');
  };

  const handleRevoke = async (devId) => {
    const reason = window.prompt(`Enter regulatory audit reason to revoke ${devId} certificate on-chain:`);
    if (!reason || !reason.trim()) return;
    try {
      const res = await certificateAPI.revoke(devId, reason.trim());
      if (res.data.success) {
        toast.success(`Revoked on-chain in Block #${res.data.receipt.blockNumber}`);
        fetchCertificates();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'On-chain revocation failed');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--navy-900)', letterSpacing: '-0.02em' }}>
          Tamper-Evident On-Chain Certificate Verification
        </h2>
        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
          Query the deployed <code>EcoLedgerDisposalRegistry</code> Solidity contract directly to verify SHA-256 certificate integrity or revocation status.
        </p>
      </div>

      {/* Live Contract Banner */}
      {chainStatus && (
        <div
          className="card"
          style={{
            padding: '14px 18px',
            marginBottom: '20px',
            background: 'linear-gradient(90deg, rgba(16, 185, 129, 0.1), var(--surface))',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '0.82rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="live-dot pulse" style={{ background: chainStatus.connected ? '#10B981' : '#EF4444' }} />
            <strong>Smart Contract:</strong>
            <span className="code-hash">{chainStatus.contractAddress || 'Not Deployed'}</span>
            {chainStatus.contractAddress && (
              <button type="button" className="btn-icon" onClick={() => copyText('Contract address', chainStatus.contractAddress)} title="Copy contract address">
                <Copy size={13} />
              </button>
            )}
          </div>
          <div className="tabular-nums">
            <strong>{chainStatus.networkName}</strong> ({chainStatus.chainId}) • Block <strong>#{chainStatus.currentBlockNumber ?? '—'}</strong>
          </div>
          {chainStatus.explorerContractUrl && (
            <a href={chainStatus.explorerContractUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              <span>Inspect on PolygonScan</span>
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      )}

      {/* Auditor Tool Card */}
      <div className="card" style={{ padding: '24px' }}>
        <div className="card-header">
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileSearch size={20} color="#059669" />
            <span>On-Chain Cryptographic Proof Auditor</span>
          </h3>
        </div>

        <form onSubmit={handleVerify}>
          <div className="grid-cols-2" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Device ID</label>
              <input
                type="text"
                placeholder="e.g. DEV-2026-0006"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)' }}
                required
              />
            </div>

            <div className="form-group">
              <label>Certificate Reference Number</label>
              <input
                type="text"
                placeholder="e.g. CERT-2026-0006-POLY"
                value={certificateNumber}
                onChange={(e) => setCertificateNumber(e.target.value)}
                style={{ fontFamily: 'var(--font-mono)' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label>SHA-256 Certificate Hash (32 bytes hex)</label>
            <input
              type="text"
              placeholder="0x…"
              value={certificateHash}
              onChange={(e) => setCertificateHash(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)' }}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <button type="button" onClick={handleTamperTest} className="btn btn-secondary btn-sm" style={{ color: '#DC2626' }}>
              Simulate Altered / Tampered Hash Test
            </button>

            <button type="submit" className="btn btn-primary" disabled={verifying}>
              <ShieldCheck size={16} />
              <span>{verifying ? 'Querying Smart Contract…' : 'Verify Certificate On-Chain'}</span>
            </button>
          </div>
        </form>

        {/* Verification Result Banner */}
        {verificationResult && (
          <div
            style={{
              marginTop: '20px',
              padding: '18px 20px',
              borderRadius: '12px',
              background: verificationResult.isValid ? '#ECFDF5' : '#FEF2F2',
              border: `1px solid ${verificationResult.isValid ? '#A7F3D0' : '#FECACA'}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              {verificationResult.isValid ? (
                <>
                  <CheckCircle2 size={24} color="#059669" />
                  <span style={{ fontSize: '1.02rem', fontWeight: 800, color: '#065F46' }}>
                    VERIFIED &amp; AUTHENTIC — MATCHES LIVE SMART CONTRACT
                  </span>
                </>
              ) : (
                <>
                  <XCircle size={24} color="#DC2626" />
                  <span style={{ fontSize: '1.02rem', fontWeight: 800, color: '#991B1B' }}>
                    {verificationResult.isRevoked
                      ? 'CERTIFICATE REVOKED ON-CHAIN'
                      : 'TAMPER DETECTED: ON-CHAIN HASH MISMATCH'}
                  </span>
                </>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', fontSize: '0.83rem', color: '#1F2937' }}>
              <div><strong>Status:</strong> {verificationResult.status}</div>
              <div><strong>Network:</strong> {verificationResult.network} ({verificationResult.chainId})</div>
              <div><strong>Block Number:</strong> #{verificationResult.blockNumber ?? 'N/A'}</div>
              <div><strong>Timestamp:</strong> {verificationResult.timestamp ? new Date(verificationResult.timestamp * 1000).toLocaleString() : 'N/A'}</div>
            </div>

            {verificationResult.recordedHash && (
              <div style={{ marginTop: '14px', display: 'grid', gap: '8px' }}>
                <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Candidate Hash</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', wordBreak: 'break-all', color: verificationResult.isValid ? '#10B981' : '#EF4444', fontWeight: 600 }}>
                    {verificationResult.candidateHash}
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>On-Chain Recorded Hash</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', wordBreak: 'break-all', color: 'var(--text-main)', fontWeight: 600 }}>
                    {verificationResult.recordedHash}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ fontSize: '0.8rem', color: verificationResult.isValid ? '#047857' : '#991B1B' }}>
                {verificationResult.details}
              </span>
              {verificationResult.explorerTxUrl && (
                <a href={verificationResult.explorerTxUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  <span>View Tx on PolygonScan</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Issued Certificates Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '18px 22px 14px', marginBottom: 0 }}>
          <h3 className="card-title">On-Chain Anchored Certificates ({certificates.length})</h3>
        </div>

        {loading ? (
          <div style={{ padding: '0 22px 22px' }}>
            <TableSkeleton rows={6} />
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Certificate Ref</th>
                  <th>Device ID</th>
                  <th>Equipment</th>
                  <th>Recycler</th>
                  <th>Block #</th>
                  <th>Status</th>
                  <th>Tx Hash</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((c) => {
                  const isRevoked = c.verification_status === 'REVOKED';
                  return (
                    <tr key={c.certificate_id}>
                      <td><span className="code-hash" style={{ fontWeight: 700 }}>{c.certificate_number}</span></td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{c.device_id}</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>{c.brand} {c.model}</td>
                      <td>{c.recycler_name}</td>
                      <td className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                        #{c.block_number ?? '—'}
                      </td>
                      <td>
                        <span className={`badge ${isRevoked ? 'badge-special-disposal' : 'badge-repaired'}`}>
                          <span className="badge-dot" />
                          {c.verification_status || 'ANCHORED'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span className="code-hash" style={{ fontSize: '0.72rem' }}>
                            {c.on_chain_tx_hash ? `${c.on_chain_tx_hash.slice(0, 10)}…${c.on_chain_tx_hash.slice(-6)}` : '—'}
                          </span>
                          {c.on_chain_tx_hash && (
                            <button type="button" className="btn-icon" onClick={() => copyText('Tx hash', c.on_chain_tx_hash)} title="Copy tx hash">
                              <Copy size={12} />
                            </button>
                          )}
                          {c.explorerTxUrl && (
                            <a href={c.explorerTxUrl} target="_blank" rel="noreferrer" className="btn-icon" title="Open in PolygonScan" style={{ color: '#2563EB' }}>
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            onClick={() => {
                              setDeviceId(c.device_id);
                              setCertificateHash(c.certificate_hash);
                              setCertificateNumber(c.certificate_number);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            Audit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const url = `${window.location.origin}/verify?cert=${encodeURIComponent(c.certificate_number)}&device=${encodeURIComponent(c.device_id)}&hash=${encodeURIComponent(c.certificate_hash)}`;
                              copyText('Public QR verify URL', url);
                            }}
                            className="btn btn-secondary btn-sm"
                            title="Copy public QR verification link"
                          >
                            <QrCode size={13} />
                          </button>
                          <a
                            href={certificateAPI.downloadPdfUrl(c.certificate_number)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-primary btn-sm"
                          >
                            <FileText size={13} />
                            <span>PDF</span>
                          </a>
                          {hasRole('ADMIN') && !isRevoked && (
                            <button
                              onClick={() => handleRevoke(c.device_id)}
                              className="btn btn-secondary btn-sm"
                              title="Revoke certificate on-chain"
                              style={{ color: '#DC2626' }}
                            >
                              <Ban size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
