import React, { useState, useEffect } from 'react';
import { transferAPI, deviceAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { ArrowRightLeft, PlusCircle } from 'lucide-react';

export default function CustodyTransfers({ setActivePage, setSelectedDeviceId }) {
  const toast = useToast();
  const [transfers, setTransfers] = useState([]);
  const [eligibleDevices, setEligibleDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [selectedDevice, setSelectedDevice] = useState('');
  const [fromLocation, setFromLocation] = useState('Central Store');
  const [toLocation, setToLocation] = useState('E-Waste Processing Lab');
  const [handledBy, setHandoverBy] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().split('T')[0]);
  const [reason, setReason] = useState('Moved for diagnostic inspection');

  useEffect(() => {
    fetchTransfers();
  }, []);

  const fetchTransfers = async () => {
    try {
      setLoading(true);
      const res = await transferAPI.list({});
      if (res.data.success) {
        setTransfers(res.data.transfers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = async () => {
    try {
      const devRes = await deviceAPI.list({});
      if (devRes.data.success) {
        setEligibleDevices(devRes.data.devices);
        if (devRes.data.devices.length > 0) setSelectedDevice(devRes.data.devices[0].device_id);
      }
      setIsModalOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await transferAPI.create({
        device_id: selectedDevice,
        from_location: fromLocation,
        to_location: toLocation,
        handled_by: handledBy,
        transfer_date: transferDate,
        reason,
      });
      if (res.data.success) {
        setIsModalOpen(false);
        setHandoverBy('');
        setReason('');
        fetchTransfers();
        toast.success('Custody transfer recorded');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Transfer failed');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Physical Custody & Equipment Transfers
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Maintain continuous chain of custody between departments, repair cells, and storage lockers.
          </p>
        </div>
        <button
          onClick={handleOpenModal}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>Record Custody Transfer</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Custody Transfer History ({transfers.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Transfer ID</th>
                <th>Device ID</th>
                <th>Equipment</th>
                <th>From Location</th>
                <th>To Location</th>
                <th>Handled By</th>
                <th>Date</th>
                <th>Transfer Reason</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((t) => (
                <tr key={t.transfer_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{t.transfer_id}</td>
                  <td>
                    <button
                      onClick={() => {
                        setSelectedDeviceId(t.device_id);
                        setActivePage('device-details');
                      }}
                      style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                    >
                      {t.device_id}
                    </button>
                  </td>
                  <td>{t.brand} {t.model}</td>
                  <td>{t.from_location}</td>
                  <td><strong style={{ color: '#0F172A' }}>{t.to_location}</strong></td>
                  <td>{t.handled_by}</td>
                  <td>{t.transfer_date}</td>
                  <td style={{ fontSize: '0.8rem' }}>{t.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transfer Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Equipment Transfer">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Device *</label>
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              required
              style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}
            >
              {eligibleDevices.map((d) => (
                <option key={d.device_id} value={d.device_id}>
                  {d.device_id} — {d.brand} {d.model} ({d.dept_name})
                </option>
              ))}
            </select>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Current / Originating Location *</label>
              <input
                type="text"
                value={fromLocation}
                onChange={(e) => setFromLocation(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Destination Location *</label>
              <input
                type="text"
                value={toLocation}
                onChange={(e) => setToLocation(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Custodian / Handled By *</label>
              <input
                type="text"
                placeholder="e.g. Amogh H (Tech)"
                value={handledBy}
                onChange={(e) => setHandoverBy(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Transfer Date *</label>
              <input
                type="date"
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Transfer Reason / Work Order *</label>
            <textarea
              rows="2"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Record Transfer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
