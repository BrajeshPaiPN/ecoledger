import React, { useState, useEffect } from 'react';
import { disposalAPI, deviceAPI, recyclerAPI, certificateAPI, blockchainAPI } from '../services/api';
import { useWallet } from '../context/WalletContext';
import { useToast } from '../context/ToastContext';
import { TableSkeleton } from '../components/Skeleton';
import Modal from '../components/Modal';
import { ShieldCheck, FileText, CheckCircle2, ExternalLink, Wallet, Server, Copy } from 'lucide-react';

export default function DisposalManagement({ setActivePage, setSelectedDeviceId }) {
  const { account, hasMetaMask, connectWallet, signRecordDisposal } = useWallet();
  const toast = useToast();
  const [disposals, setDisposals] = useState([]);
  const [eligibleDevices, setEligibleDevices] = useState([]);
  const [recyclers, setRecyclers] = useState([]);
  const [chainStatus, setChainStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] = useState(null);

  const [selectedDevice, setSelectedDevice] = useState('');
  const [selectedRecycler, setSelectedRecycler] = useState('');
  const [method, setMethod] = useState('Certified High-Temp Smelting & Rare Earth Metal Recovery');
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().split('T')[0]);
  const [targetStatus, setTargetStatus] = useState('RECYCLED');
  const [remarks, setRemarks] = useState('');
  const [signingMode, setSigningMode] = useState('BACKEND');

  useEffect(() => {
    fetchDisposals();
    blockchainAPI.getStatus().then((r) => setChainStatus(r.data)).catch(() => {});
  }, []);

  const fetchDisposals = async () => {
    try {
      setLoading(true);
      const res = await disposalAPI.list();
      if (res.data.success) setDisposals(res.data.disposals);
    } catch {
      toast.error('Failed to load disposal records');
    } finally {
      setLoading(false);
    }
  };

  const copyText = (label, val) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  const handleOpenModal = async () => {
    try {
      const [devRes, recRes] = await Promise.all([deviceAPI.list({}), recyclerAPI.list()]);

      if (devRes.data.success) {
        const eligible = devRes.data.devices.filter(
          (d) => d.current_status === 'READY_FOR_DISPOSAL' || d.current_status === 'SPECIAL_DISPOSAL' || d.current_status === 'INSPECTED'
        );
        setEligibleDevices(eligible);
        if (eligible.length > 0) {
          setSelectedDevice(eligible[0].device_id);
          if (eligible[0].current_status === 'SPECIAL_DISPOSAL') {
            setTargetStatus('SPECIAL_DISPOSAL');
            setMethod('Chemical Neutralization & Hazardous Encapsulation');
          }
        }
      }

      if (recRes.data.success) {
        setRecyclers(recRes.data.recyclers);
        if (recRes.data.recyclers.length > 0) setSelectedRecycler(recRes.data.recyclers[0].recycler_id);
      }

      setIsModalOpen(true);
    } catch {
      toast.error('Could not load eligible devices');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let extraMetaMaskFields = {};

      if (signingMode === 'METAMASK') {
        if (!hasMetaMask) throw new Error('MetaMask extension is not installed.');
        if (!account) {
          const connected = await connectWallet();
          if (!connected) throw new Error('MetaMask connection required.');
        }

        const prepRes = await disposalAPI.prepare({
          device_id: selectedDevice,
          recycler_id: selectedRecycler,
          method,
          disposal_date: disposalDate,
        });
        const { certificateNumber, certificateHash, contractAddress } = prepRes.data;
        const abi = chainStatus?.abi;
        if (!contractAddress || !abi) throw new Error('Contract address or ABI unavailable.');

        const mmReceipt = await signRecordDisposal({
          contractAddress,
          abi,
          deviceId: selectedDevice,
          certificateNumber,
          certificateHash,
          recyclerId: selectedRecycler,
          disposalMethod: method,
        });

        extraMetaMaskFields = {
          metamask_tx_hash: mmReceipt.txHash,
          certificate_number: certificateNumber,
          certificate_hash: certificateHash,
        };
      }

      const res = await disposalAPI.createAndAnchor({
        device_id: selectedDevice,
        recycler_id: selectedRecycler,
        method,
        disposal_date: disposalDate,
        target_status: targetStatus,
        remarks,
        ...extraMetaMaskFields,
      });

      if (res.data.success) {
        setIsModalOpen(false);
        setReceiptResult(res.data);
        toast.success(`Anchored on-chain in Block #${res.data.blockchainReceipt.blockNumber}`);
        fetchDisposals();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Disposal anchoring failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--navy-900)', letterSpacing: '-0.02em' }}>
            Certified E-Waste Disposal &amp; On-Chain Anchoring
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Execute formal disposal handovers with real smart contract transactions on <strong>{chainStatus?.networkName || 'Polygon EVM'}</strong>.
          </p>
        </div>
        <button onClick={handleOpenModal} className="btn btn-primary">
          <ShieldCheck size={16} />
          <span>Anchor New Disposal Proof</span>
        </button>
      </div>

      {chainStatus && (
        <div className="card" style={{ padding: '14px 18px', marginBottom: '20px', background: 'linear-gradient(90deg, #F0FDF4, #F8FAFC)', border: '1px solid #A7F3D0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', fontSize: '0.82rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="live-dot pulse" style={{ background: chainStatus.connected ? '#10B981' : '#EF4444' }} />
            <strong>Contract:</strong>
            <span className="code-hash" style={{ background: '#FFFFFF' }}>{chainStatus.contractAddress || 'Not Deployed'}</span>
          </div>
          <div className="tabular-nums">
            Block <strong>#{chainStatus.currentBlockNumber ?? '—'}</strong> • Chain ID <strong>{chainStatus.chainId}</strong>
          </div>
          {chainStatus.explorerContractUrl && (
            <a href={chainStatus.explorerContractUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
              <span>PolygonScan</span>
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '18px 22px 14px', marginBottom: 0 }}>
          <h3 className="card-title">Anchored Disposal Records ({disposals.length})</h3>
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
                  <th>Disposal ID</th>
                  <th>Device ID</th>
                  <th>Equipment</th>
                  <th>Recycler Partner</th>
                  <th>Certificate Ref</th>
                  <th>Block #</th>
                  <th>On-Chain Proof</th>
                  <th style={{ textAlign: 'right' }}>Certificate</th>
                </tr>
              </thead>
              <tbody>
                {disposals.map((d) => (
                  <tr key={d.disposal_id}>
                    <td><span className="code-hash" style={{ fontWeight: 700 }}>{d.disposal_id}</span></td>
                    <td>
                      <button
                        onClick={() => {
                          setSelectedDeviceId(d.device_id);
                          setActivePage('device-details');
                        }}
                        style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 700, cursor: 'pointer', padding: 0, fontFamily: 'var(--font-mono)' }}
                      >
                        {d.device_id}
                      </button>
                    </td>
                    <td style={{ fontWeight: 600, color: '#0F172A' }}>{d.brand} {d.model}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{d.recycler_name}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{d.license_number}</div>
                    </td>
                    <td><span className="code-hash" style={{ fontSize: '0.74rem' }}>{d.certificate_number || 'CERT-ANCHORED'}</span></td>
                    <td className="tabular-nums" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                      #{d.block_number ?? '—'}
                    </td>
                    <td>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span className="badge badge-repaired">
                          <span className="badge-dot" />
                          On-Chain
                        </span>
                        {d.explorerTxUrl && (
                          <a href={d.explorerTxUrl} target="_blank" rel="noreferrer" className="btn-icon" title="View on PolygonScan" style={{ color: '#2563EB' }}>
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <a
                        href={certificateAPI.downloadPdfUrl(d.certificate_number || d.disposal_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <FileText size={13} />
                        <span>PDF</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Anchor Certified Disposal On-Chain">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Device for Disposal *</label>
            <select
              value={selectedDevice}
              onChange={(e) => {
                setSelectedDevice(e.target.value);
                const dev = eligibleDevices.find((x) => x.device_id === e.target.value);
                if (dev && dev.current_status === 'SPECIAL_DISPOSAL') {
                  setTargetStatus('SPECIAL_DISPOSAL');
                  setMethod('Chemical Neutralization & Hazardous Encapsulation');
                } else {
                  setTargetStatus('RECYCLED');
                  setMethod('Certified High-Temp Smelting & Rare Earth Metal Recovery');
                }
              }}
              required
              style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}
            >
              {eligibleDevices.map((d) => (
                <option key={d.device_id} value={d.device_id}>
                  {d.device_id} — {d.brand} {d.model} ({d.dept_name}) [{d.current_status}]
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Authorized Recycling Facility *</label>
            <select value={selectedRecycler} onChange={(e) => setSelectedRecycler(e.target.value)} required>
              {recyclers.map((r) => (
                <option key={r.recycler_id} value={r.recycler_id}>
                  {r.name} ({r.license_number})
                </option>
              ))}
            </select>
          </div>

          <div className="grid-cols-2" style={{ marginBottom: 0 }}>
            <div className="form-group">
              <label>Final Lifecycle State *</label>
              <select value={targetStatus} onChange={(e) => setTargetStatus(e.target.value)} required>
                <option value="RECYCLED">RECYCLED (Material recovery)</option>
                <option value="SPECIAL_DISPOSAL">SPECIAL DISPOSAL (Hazardous neutralization)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Execution Date *</label>
              <input type="date" value={disposalDate} onChange={(e) => setDisposalDate(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label>Certified Disposal / Processing Method *</label>
            <input type="text" value={method} onChange={(e) => setMethod(e.target.value)} required />
          </div>

          <div className="form-group">
            <label>Transaction Signing Mode</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setSigningMode('BACKEND')}
                className="btn btn-secondary btn-sm"
                style={{
                  borderColor: signingMode === 'BACKEND' ? '#059669' : undefined,
                  background: signingMode === 'BACKEND' ? '#ECFDF5' : undefined,
                  color: signingMode === 'BACKEND' ? '#065F46' : undefined,
                }}
              >
                <Server size={14} />
                <span>Institutional Signer</span>
              </button>
              <button
                type="button"
                onClick={() => setSigningMode('METAMASK')}
                className="btn btn-secondary btn-sm"
                style={{
                  borderColor: signingMode === 'METAMASK' ? '#EA580C' : undefined,
                  background: signingMode === 'METAMASK' ? '#FFF7ED' : undefined,
                  color: signingMode === 'METAMASK' ? '#9A3412' : undefined,
                }}
              >
                <Wallet size={14} />
                <span>MetaMask Browser Sign</span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label>Compliance Notes &amp; Regulatory Citation</label>
            <textarea rows="2" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. Processed under Schedule II of E-Waste Management Rules 2022." />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Confirming On-Chain…' : signingMode === 'METAMASK' ? 'Sign with MetaMask' : 'Submit & Anchor On-Chain'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Receipt Modal */}
      <Modal isOpen={Boolean(receiptResult)} onClose={() => setReceiptResult(null)} title="Disposal Certificate Anchored On-Chain!">
        {receiptResult && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <div style={{ width: '56px', height: '56px', background: '#D1FAE5', color: '#059669', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Real EVM Transaction Confirmed</h3>
              <p style={{ fontSize: '0.82rem', color: '#64748B' }}>{receiptResult.certificateNumber}</p>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px', marginBottom: '18px', fontSize: '0.82rem' }}>
              <div style={{ marginBottom: '10px' }}>
                <span style={{ color: '#64748B', fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase' }}>Certificate SHA-256</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                  <div className="code-hash" style={{ flex: 1 }}>{receiptResult.certificateHash}</div>
                  <button type="button" className="btn-icon" onClick={() => copyText('Certificate hash', receiptResult.certificateHash)}>
                    <Copy size={13} />
                  </button>
                </div>
              </div>
              <div>
                <span style={{ color: '#64748B', fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase' }}>On-Chain Tx Hash</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                  <div className="code-hash" style={{ flex: 1 }}>{receiptResult.blockchainReceipt.txHash}</div>
                  <button type="button" className="btn-icon" onClick={() => copyText('Tx hash', receiptResult.blockchainReceipt.txHash)}>
                    <Copy size={13} />
                  </button>
                </div>
              </div>
              <div style={{ marginTop: '12px', color: '#059669', fontWeight: 700 }}>
                Block #{receiptResult.blockchainReceipt.blockNumber} • Gas: {receiptResult.blockchainReceipt.gasUsed} • Chain ID: {receiptResult.blockchainReceipt.chainId}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              {receiptResult.blockchainReceipt.explorerTxUrl && (
                <a href={receiptResult.blockchainReceipt.explorerTxUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
                  <span>View on PolygonScan</span>
                  <ExternalLink size={15} />
                </a>
              )}
              <a href={certificateAPI.downloadPdfUrl(receiptResult.certificateNumber)} target="_blank" rel="noreferrer" className="btn btn-primary">
                <FileText size={16} />
                <span>Download Official PDF</span>
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
