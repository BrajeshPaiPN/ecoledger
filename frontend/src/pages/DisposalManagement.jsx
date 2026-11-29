import React, { useState, useEffect } from 'react';
import { disposalAPI, deviceAPI, recyclerAPI, certificateAPI } from '../services/api';
import Modal from '../components/Modal';
import { Trash2, ShieldCheck, PlusCircle, FileText, CheckCircle2, ArrowRight } from 'lucide-react';

export default function DisposalManagement({ setActivePage, setSelectedDeviceId }) {
  const [disposals, setDisposals] = useState([]);
  const [eligibleDevices, setEligibleDevices] = useState([]);
  const [recyclers, setRecyclers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receiptResult, setReceiptResult] = useState(null);

  // Form
  const [selectedDevice, setSelectedDevice] = useState('');
  const [selectedRecycler, setSelectedRecycler] = useState('');
  const [method, setMethod] = useState('Certified High-Temp Smelting & Rare Earth Metal Recovery');
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().split('T')[0]);
  const [targetStatus, setTargetStatus] = useState('RECYCLED');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchDisposals();
  }, []);

  const fetchDisposals = async () => {
    try {
      setLoading(true);
      const res = await disposalAPI.list();
      if (res.data.success) {
        setDisposals(res.data.disposals);
      }
    } catch (err) {
      console.error('Error fetching disposals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = async () => {
    try {
      const [devRes, recRes] = await Promise.all([
        deviceAPI.list({}),
        recyclerAPI.list(),
      ]);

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
        if (recRes.data.recyclers.length > 0) {
          setSelectedRecycler(recRes.data.recyclers[0].recycler_id);
        }
      }

      setIsModalOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await disposalAPI.createAndAnchor({
        device_id: selectedDevice,
        recycler_id: selectedRecycler,
        method,
        disposal_date: disposalDate,
        target_status: targetStatus,
        remarks,
      });

      if (res.data.success) {
        setIsModalOpen(false);
        setReceiptResult(res.data);
        fetchDisposals();
      }
    } catch (err) {
      alert(err.response?.data?.error || err.message || 'Disposal anchoring failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Certified E-Waste Disposal & Blockchain Anchoring
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Execute formal end-of-life disposal handovers with cryptographic proof anchored on the Polygon testnet ledger.
          </p>
        </div>
        <button
          onClick={handleOpenModal}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <ShieldCheck size={16} />
          <span>Anchor New Disposal Proof</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Anchored Disposal Records ({disposals.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Disposal ID</th>
                <th>Device ID</th>
                <th>Equipment</th>
                <th>Recycler Partner</th>
                <th>Disposal Method</th>
                <th>Certificate Ref</th>
                <th>Date</th>
                <th>Blockchain Proof</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {disposals.map((d) => (
                <tr key={d.disposal_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{d.disposal_id}</td>
                  <td>
                    <button
                      onClick={() => {
                        setSelectedDeviceId(d.device_id);
                        setActivePage('device-details');
                      }}
                      style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      {d.device_id}
                    </button>
                  </td>
                  <td>{d.brand} {d.model}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{d.recycler_name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{d.license_number}</div>
                  </td>
                  <td style={{ fontSize: '0.8rem', maxWidth: '220px' }}>{d.method}</td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.78rem' }}>
                      {d.certificate_number || 'CERT-ANCHORED'}
                    </span>
                  </td>
                  <td>{d.disposal_date}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#047857', fontSize: '0.75rem', fontWeight: 700 }}>
                      <ShieldCheck size={14} />
                      <span>Polygon Verified</span>
                    </div>
                  </td>
                  <td>
                    <a
                      href={certificateAPI.downloadPdfUrl(d.certificate_number || d.disposal_id)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-secondary btn-sm"
                      title="Download PDF Certificate"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <FileText size={14} />
                      <span>PDF</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disposal Form Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Anchor Certified Disposal on Polygon">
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
            <select
              value={selectedRecycler}
              onChange={(e) => setSelectedRecycler(e.target.value)}
              required
            >
              {recyclers.map((r) => (
                <option key={r.recycler_id} value={r.recycler_id}>
                  {r.name} ({r.license_number})
                </option>
              ))}
            </select>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Final Lifecycle State *</label>
              <select value={targetStatus} onChange={(e) => setTargetStatus(e.target.value)} required>
                <option value="RECYCLED">RECYCLED (Material recovery)</option>
                <option value="SPECIAL_DISPOSAL">SPECIAL DISPOSAL (Hazardous neutralization)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Execution Date *</label>
              <input
                type="date"
                value={disposalDate}
                onChange={(e) => setDisposalDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Certified Disposal / Processing Method *</label>
            <input
              type="text"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Compliance Notes & Regulatory Citation</label>
            <textarea
              rows="2"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Processed in accordance with Schedule II of E-Waste Management Rules 2022."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Anchoring to Polygon...' : 'Submit & Anchor on Blockchain'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Success Receipt Modal */}
      <Modal isOpen={Boolean(receiptResult)} onClose={() => setReceiptResult(null)} title="Disposal Certificate Anchored!">
        {receiptResult && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <div style={{ width: '56px', height: '56px', background: '#D1FAE5', color: '#059669', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Proof Confirmed on Polygon</h3>
              <p style={{ fontSize: '0.82rem', color: '#64748B' }}>Certificate Reference: {receiptResult.certificateNumber}</p>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px', marginBottom: '18px', fontSize: '0.84rem' }}>
              <div style={{ marginBottom: '8px' }}>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Certificate SHA-256:</span>
                <div className="code-hash">{receiptResult.certificateHash}</div>
              </div>
              <div>
                <span style={{ color: '#64748B', fontWeight: 600 }}>Polygon Tx Hash:</span>
                <div className="code-hash">{receiptResult.blockchainReceipt.txHash}</div>
              </div>
              <div style={{ marginTop: '8px', color: '#059669', fontWeight: 700 }}>
                Block Number: {receiptResult.blockchainReceipt.blockNumber} • Network: {receiptResult.blockchainReceipt.network}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <a
                href={certificateAPI.downloadPdfUrl(receiptResult.certificateNumber)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FileText size={16} />
                <span>Download Official Certificate (PDF)</span>
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
