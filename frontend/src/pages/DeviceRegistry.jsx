import React, { useState, useEffect } from 'react';
import { deviceAPI, departmentAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import Modal from '../components/Modal';
import {
  Search,
  Filter,
  PlusCircle,
  QrCode,
  FileText,
  AlertCircle,
  Wrench,
  Download,
} from 'lucide-react';

export default function DeviceRegistry({ setActivePage, setSelectedDeviceId }) {
  const [devices, setDevices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // QR Modal
  const [qrModalDevice, setQrModalDevice] = useState(null);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [search, selectedDept, selectedStatus, selectedCategory]);

  const fetchMetadata = async () => {
    try {
      const [deptRes, typeRes] = await Promise.all([
        departmentAPI.list(),
        deviceAPI.getTypes(),
      ]);
      if (deptRes.data.success) setDepartments(deptRes.data.departments);
      if (typeRes.data.success) setTypes(typeRes.data.deviceTypes);
    } catch (err) {
      console.error('Error fetching metadata:', err);
    }
  };

  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await deviceAPI.list({
        search,
        department: selectedDept,
        status: selectedStatus,
        category: selectedCategory,
      });
      if (res.data.success) {
        setDevices(res.data.devices);
      }
    } catch (err) {
      console.error('Error fetching devices:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Institutional Equipment Registry
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Unified catalog of electronic hardware with unique identifiers, QR tracking, and full lifecycle traceability.
          </p>
        </div>
        <button
          onClick={() => setActivePage('register-device')}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>Register New Device</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '12px' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search by Device ID, Serial #, Brand, Model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
          </div>

          <select value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>
            ))}
          </select>

          <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
            <option value="">All Categories</option>
            {types.map((t) => (
              <option key={t.type_id} value={t.type_id}>{t.category}</option>
            ))}
          </select>

          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
            <option value="">All Lifecycle Statuses</option>
            <option value="REGISTERED">REGISTERED</option>
            <option value="COLLECTED">COLLECTED</option>
            <option value="INSPECTED">INSPECTED</option>
            <option value="UNDER_REPAIR">UNDER REPAIR</option>
            <option value="REPAIRED">REPAIRED</option>
            <option value="READY_FOR_DISPOSAL">READY FOR DISPOSAL</option>
            <option value="DONATED">DONATED</option>
            <option value="RECYCLED">RECYCLED</option>
            <option value="SPECIAL_DISPOSAL">SPECIAL DISPOSAL</option>
          </select>
        </div>
      </div>

      {/* Devices Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Registered Assets ({devices.length})</h3>
          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Showing live query results</span>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Brand & Model</th>
                <th>Department</th>
                <th>Category</th>
                <th>Status</th>
                <th>Condition</th>
                <th>Valuation</th>
                <th>Hazardous</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {devices.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    No devices matched your query filters.
                  </td>
                </tr>
              ) : (
                devices.map((dev) => (
                  <tr key={dev.device_id}>
                    <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      {dev.device_id}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{dev.brand} {dev.model}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', fontFamily: 'var(--font-mono)' }}>
                        S/N: {dev.serial_number}
                      </div>
                    </td>
                    <td>{dev.dept_name}</td>
                    <td>{dev.category}</td>
                    <td><StatusBadge status={dev.current_status} /></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{ width: '40px', height: '6px', background: '#E2E8F0', borderRadius: '3px', overflow: 'hidden' }}>
                          <div style={{ width: `${(dev.condition_score / 10) * 100}%`, height: '100%', background: dev.condition_score >= 7 ? '#10B981' : dev.condition_score >= 4 ? '#F59E0B' : '#EF4444' }} />
                        </div>
                        <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>{dev.condition_score}/10</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>Rs. {parseFloat(dev.estimated_value || 0).toLocaleString()}</td>
                    <td>
                      {dev.hazardous ? (
                        <span style={{ background: '#FEE2E2', color: '#DC2626', padding: '3px 7px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700 }}>
                          HAZARDOUS
                        </span>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>None</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          onClick={() => {
                            setSelectedDeviceId(dev.device_id);
                            setActivePage('device-details');
                          }}
                          className="btn btn-secondary btn-sm"
                          title="View Full Lifecycle History"
                        >
                          <FileText size={14} />
                        </button>
                        <button
                          onClick={() => setQrModalDevice(dev)}
                          className="btn btn-secondary btn-sm"
                          title="View Equipment QR Label"
                        >
                          <QrCode size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Code Modal */}
      <Modal
        isOpen={Boolean(qrModalDevice)}
        onClose={() => setQrModalDevice(null)}
        title="Physical Equipment QR Label"
        maxWidth="440px"
      >
        {qrModalDevice && (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ background: '#F8FAFC', border: '2px dashed #CBD5E1', borderRadius: '12px', padding: '20px', display: 'inline-block', marginBottom: '14px' }}>
              <img
                src={qrModalDevice.qr_code}
                alt={`QR for ${qrModalDevice.device_id}`}
                style={{ width: '180px', height: '180px', display: 'block', margin: '0 auto' }}
              />
              <div style={{ marginTop: '10px', fontWeight: 800, fontFamily: 'var(--font-mono)', fontSize: '1.05rem', color: '#0F172A' }}>
                {qrModalDevice.device_id}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
                {qrModalDevice.brand} {qrModalDevice.model}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                S/N: {qrModalDevice.serial_number}
              </div>
            </div>

            <p style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '16px' }}>
              Attach this scannable label directly to the physical asset during institutional intake.
            </p>

            <button
              onClick={() => window.print()}
              className="btn btn-primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Download size={14} />
              <span>Print Label</span>
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
