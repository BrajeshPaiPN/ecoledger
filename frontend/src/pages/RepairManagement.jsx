import React, { useState, useEffect } from 'react';
import { repairAPI, deviceAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { Wrench, CheckCircle, PlusCircle, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';

export default function RepairManagement({ deviceId, setActivePage, setSelectedDeviceId }) {
  const toast = useToast();
  const [repairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [eligibleDevices, setEligibleDevices] = useState([]);
  const [targetDevice, setTargetDevice] = useState(deviceId || '');
  const [problemDescription, setProblemDescription] = useState('');
  const [estCost, setEstCost] = useState(3000);

  // Update Status Modal
  const [selectedRepair, setSelectedRepair] = useState(null);
  const [newStatus, setNewStatus] = useState('COMPLETED');
  const [partsReplaced, setPartsReplaced] = useState('');
  const [actualCost, setActualCost] = useState(0);
  const [postCondition, setPostCondition] = useState('EXCELLENT');
  const [repairNotes, setRepairNotes] = useState('');

  useEffect(() => {
    fetchRepairs();
  }, [statusFilter]);

  const fetchRepairs = async () => {
    try {
      setLoading(true);
      const res = await repairAPI.list({ status: statusFilter });
      if (res.data.success) {
        setRepairs(res.data.repairs);
      }
    } catch (err) {
      console.error('Error fetching repairs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = async () => {
    try {
      const devRes = await deviceAPI.list({});
      if (devRes.data.success) {
        const eligible = devRes.data.devices.filter(
          (d) => d.current_status === 'INSPECTED' || d.current_status === 'COLLECTED' || d.current_status === 'UNDER_REPAIR'
        );
        setEligibleDevices(eligible);
        if (!targetDevice && eligible.length > 0) setTargetDevice(eligible[0].device_id);
      }
      setIsCreateOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await repairAPI.create({
        device_id: targetDevice,
        problem_description: problemDescription,
        repair_cost: parseFloat(estCost),
      });
      if (res.data.success) {
        setIsCreateOpen(false);
        setProblemDescription('');
        fetchRepairs();
        toast.success('Repair work order created');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to create repair job');
    }
  };

  const handleOpenUpdate = (rep) => {
    setSelectedRepair(rep);
    setNewStatus('COMPLETED');
    setPartsReplaced(rep.parts_replaced || '');
    setActualCost(parseFloat(rep.repair_cost || 0));
    setPostCondition('EXCELLENT');
    setRepairNotes('');
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRepair) return;

    try {
      const res = await repairAPI.updateStatus(selectedRepair.repair_id, {
        status: newStatus,
        parts_replaced: partsReplaced,
        repair_cost: parseFloat(actualCost),
        post_condition: postCondition,
        remarks: repairNotes,
        quality_assurance_checklist: [
          { testItem: 'Diagnostic boot stress test', passed: true },
          { testItem: 'Component continuity test', passed: true },
        ],
      });
      if (res.data.success) {
        setSelectedRepair(null);
        fetchRepairs();
        toast.success(`Repair marked as ${newStatus}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to update repair status');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Repair & Refurbishment Management
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Work order lifecycle tracking: diagnosis, replacement component parts, labor expenses, and bench stress testing.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>New Repair Work Order</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '14px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748B' }}>Filter by Status:</span>
          {['', 'IN_PROGRESS', 'COMPLETED', 'FAILED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
            >
              {st === '' ? 'All Jobs' : st.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Repairs Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Repair Work Orders ({repairs.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Device ID</th>
                <th>Equipment</th>
                <th>Department</th>
                <th>Technician</th>
                <th>Status</th>
                <th>Cost (INR)</th>
                <th>Timeline</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {repairs.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    No repair jobs found matching the selected filter.
                  </td>
                </tr>
              ) : (
                repairs.map((rep) => (
                  <tr key={rep.repair_id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{rep.repair_id}</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>
                      <button
                        onClick={() => {
                          setSelectedDeviceId(rep.device_id);
                          setActivePage('device-details');
                        }}
                        style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        {rep.device_id}
                      </button>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{rep.brand} {rep.model}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{rep.serial_number}</div>
                    </td>
                    <td>{rep.dept_name}</td>
                    <td>{rep.technician_name || 'Staff Specialist'}</td>
                    <td>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '12px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          background: rep.status === 'COMPLETED' ? '#D1FAE5' : rep.status === 'IN_PROGRESS' ? '#FEF3C7' : '#FEE2E2',
                          color: rep.status === 'COMPLETED' ? '#047857' : rep.status === 'IN_PROGRESS' ? '#B45309' : '#B91C1C',
                        }}
                      >
                        {rep.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>Rs. {parseFloat(rep.repair_cost || 0).toLocaleString()}</td>
                    <td>
                      <div style={{ fontSize: '0.78rem' }}>Started: {rep.start_date}</div>
                      {rep.completion_date && (
                        <div style={{ fontSize: '0.74rem', color: '#059669' }}>Done: {rep.completion_date}</div>
                      )}
                    </td>
                    <td>
                      {rep.status === 'IN_PROGRESS' ? (
                        <button
                          onClick={() => handleOpenUpdate(rep)}
                          className="btn btn-primary btn-sm"
                        >
                          Update Status
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setSelectedDeviceId(rep.device_id);
                            setActivePage('device-details');
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          View QA Doc
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Issue Repair Work Order">
        <form onSubmit={handleCreateSubmit}>
          <div className="form-group">
            <label>Select Device Requiring Repair *</label>
            <select
              value={targetDevice}
              onChange={(e) => setTargetDevice(e.target.value)}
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

          <div className="form-group">
            <label>Fault / Problem Description *</label>
            <textarea
              rows="3"
              value={problemDescription}
              onChange={(e) => setProblemDescription(e.target.value)}
              placeholder="e.g. Broken hinge, blown capacitor, thermal repasting required..."
              required
            />
          </div>

          <div className="form-group">
            <label>Estimated Repair Expense (INR)</label>
            <input
              type="number"
              min="0"
              step="500"
              value={estCost}
              onChange={(e) => setEstCost(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Issue Work Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Status Modal */}
      <Modal isOpen={Boolean(selectedRepair)} onClose={() => setSelectedRepair(null)} title="Update Repair Job Status">
        {selectedRepair && (
          <form onSubmit={handleUpdateSubmit}>
            <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.84rem' }}>
              <strong>Device:</strong> {selectedRepair.device_id} — {selectedRepair.brand} {selectedRepair.model}
              <div style={{ color: '#64748B', marginTop: '4px' }}>Fault: {selectedRepair.problem_description}</div>
            </div>

            <div className="form-group">
              <label>Resolution Status *</label>
              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} required>
                <option value="COMPLETED">COMPLETED (Hardware verified, stress test passed)</option>
                <option value="FAILED">FAILED (Beyond component salvage, mark ready for disposal)</option>
                <option value="IN_PROGRESS">IN_PROGRESS (Awaiting spare parts)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Replaced Components / Parts Logged</label>
              <input
                type="text"
                placeholder="e.g. Dell OEM Fan Assembly (DP/N 09H8N3), Thermal Paste"
                value={partsReplaced}
                onChange={(e) => setPartsReplaced(e.target.value)}
              />
            </div>

            <div className="grid-cols-2">
              <div className="form-group">
                <label>Final Actual Repair Cost (INR)</label>
                <input
                  type="number"
                  min="0"
                  value={actualCost}
                  onChange={(e) => setActualCost(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Post-Repair Condition Grade</label>
                <select value={postCondition} onChange={(e) => setPostCondition(e.target.value)}>
                  <option value="EXCELLENT">EXCELLENT (Like-new)</option>
                  <option value="GOOD">GOOD (Stable pass)</option>
                  <option value="FAIR">FAIR (Secondary lab grade)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Bench Testing Observations / QA Notes</label>
              <textarea
                rows="2"
                value={repairNotes}
                onChange={(e) => setRepairNotes(e.target.value)}
                placeholder="e.g. Unit ran under 100% stress load for 2 hours with stable temperature < 70C."
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
              <button type="button" onClick={() => setSelectedRepair(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Save & Update Lifecycle State
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
