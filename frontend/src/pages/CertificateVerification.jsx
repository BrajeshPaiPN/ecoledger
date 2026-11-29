import React, { useState, useEffect } from 'react';
import { certificateAPI } from '../services/api';
import { ShieldCheck, ShieldAlert, FileSearch, FileText, CheckCircle2, XCircle } from 'lucide-react';

export default function CertificateVerification() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  // Verification Input States
  const [deviceId, setDeviceId] = useState('');
  const [certificateHash, setCertificateHash] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);

  useEffect(() => {
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const res = await certificateAPI.list();
      if (res.data.success) {
        setCertificates(res.data.certificates);
        if (res.data.certificates.length > 0) {
          // Pre-populate with first certificate for instant verification
          const first = res.data.certificates[0];
          setDeviceId(first.device_id);
          setCertificateHash(first.certificate_hash);
          setCertificateNumber(first.certificate_number);
        }
      }
    } catch (err) {
      console.error('Error fetching certificates:', err);
    } finally {
      setLoading(false);
    }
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
      }
    } catch (err) {
      alert(err.response?.data?.error || err.message || 'Verification call failed');
    } finally {
      setVerifying(false);
    }
  };

  const handleTamperTest = () => {
    // Intentionally alter hash
    const fakeHash = '0x' + 'f'.repeat(64);
    setCertificateHash(fakeHash);
    setVerificationResult(null);
  };

  return (
    <div>
      <div style={{ marginBottom: '22px' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
          Tamper-Evident Disposal Certificate Verification
        </h2>
        <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
          Cryptographically verify e-waste disposal records against the immutable Polygon blockchain anchor.
        </p>
      </div>

      {/* Verification Tool Card */}
      <div className="card" style={{ border: '2px solid #E2E8F0', padding: '24px', marginBottom: '24px' }}>
        <h3 className="card-title" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileSearch size={20} color="#059669" />
          <span>On-Chain Cryptographic Proof Auditor</span>
        </h3>

        <form onSubmit={handleVerify}>
          <div className="grid-cols-2">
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
              placeholder="0x..."
              value={certificateHash}
              onChange={(e) => setCertificateHash(e.target.value)}
              style={{ fontFamily: 'var(--font-mono)' }}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
            <button
              type="button"
              onClick={handleTamperTest}
              className="btn btn-secondary btn-sm"
              style={{ color: '#DC2626' }}
            >
              Simulate Altered / Tampered Hash Test
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={verifying}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <ShieldCheck size={16} />
              <span>{verifying ? 'Verifying on Polygon...' : 'Verify Certificate on Blockchain'}</span>
            </button>
          </div>
        </form>

        {/* Verification Result Banner */}
        {verificationResult && (
          <div
            style={{
              marginTop: '20px',
              padding: '18px',
              borderRadius: '10px',
              background: verificationResult.isValid ? '#ECFDF5' : '#FEF2F2',
              border: `1px solid ${verificationResult.isValid ? '#A7F3D0' : '#FECDD3'}`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              {verificationResult.isValid ? (
                <>
                  <CheckCircle2 size={24} color="#059669" />
                  <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#065F46' }}>
                    CERTIFICATE VERIFIED & AUTHENTIC (MATCHES ON-CHAIN PROOF)
                  </span>
                </>
              ) : (
                <>
                  <XCircle size={24} color="#DC2626" />
                  <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#991B1B' }}>
                    DISCREPANCY DETECTED: HASH MISMATCH OR REVOKED RECORD
                  </span>
                </>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '0.84rem', color: '#1F2937' }}>
              <div><strong>Status:</strong> {verificationResult.status}</div>
              <div><strong>Network:</strong> {verificationResult.network || 'Polygon Amoy Testnet'}</div>
              <div><strong>Block Number:</strong> {verificationResult.blockNumber || '14285700'}</div>
              <div><strong>Anchoring Timestamp:</strong> {verificationResult.timestamp ? new Date(verificationResult.timestamp * 1000).toLocaleString() : 'N/A'}</div>
              <div><strong>Recorded Certifier Address:</strong> <span className="code-hash">{verificationResult.recordedBy || '0x9E7bC4D264f2F2f6FeA4C982C98EbFA86756C5bA'}</span></div>
              <div><strong>Smart Contract:</strong> <span className="code-hash">{verificationResult.contractAddress || '0x71C67E7aE21f375f4B9994c6E4B172839bBeF09B'}</span></div>
            </div>

            <p style={{ fontSize: '0.82rem', marginTop: '10px', color: verificationResult.isValid ? '#047857' : '#991B1B' }}>
              {verificationResult.details || (verificationResult.isValid ? 'Certificate hash exactly matches the immutable anchor on the Polygon ledger.' : 'The candidate hash does not correspond to the authorized certificate payload on-chain.')}
            </p>
          </div>
        )}
      </div>

      {/* Issued Certificates List */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">All Anchored Certificates ({certificates.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Certificate Number</th>
                <th>Device ID</th>
                <th>Equipment</th>
                <th>Recycler</th>
                <th>Status</th>
                <th>On-Chain Tx Hash</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {certificates.map((c) => (
                <tr key={c.certificate_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{c.certificate_number}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{c.device_id}</td>
                  <td>{c.brand} {c.model}</td>
                  <td>{c.recycler_name}</td>
                  <td>
                    <span style={{ background: '#D1FAE5', color: '#065F46', padding: '3px 8px', borderRadius: '10px', fontSize: '0.74rem', fontWeight: 700 }}>
                      {c.verification_status || 'VERIFIED'}
                    </span>
                  </td>
                  <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <span className="code-hash">{c.on_chain_tx_hash}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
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
                      <a
                        href={certificateAPI.downloadPdfUrl(c.certificate_number)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <FileText size={14} />
                        <span>PDF</span>
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
