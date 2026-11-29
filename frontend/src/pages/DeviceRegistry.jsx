import React, { useState, useEffect, useMemo } from 'react';
import { deviceAPI, departmentAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import Modal from '../components/Modal';
import {
  Search,
  PlusCircle,
  QrCode,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const PAGE_SIZE = 12;

export default function DeviceRegistry({ setActivePage, setSelectedDeviceId }) {
  const [devices, setDevices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [quickFilter, setQuickFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEWEST');
  const [page, setPage] = useState(1);

  // QR Modal
  const [qrModalDevice, setQrModalDevice] = useState(null);

  useEffect(() => {
    fetchMetadata();
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [search, selectedDept, selectedStatus, selectedCategory]);

  useEffect(() => {
    setPage(1);
  }, [search, selectedDept, selectedStatus, selectedCategory, quickFilter, sortBy]);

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

  const processedDevices = useMemo(() => {
    let list = [...devices];
    if (quickFilter === 'HAZARDOUS') {
      list = list.filter((d) => Boolean(d.hazardous));
    } else if (quickFilter === 'AWAITING_INSPECTION') {
      list = list.filter((d) => d.current_status === 'REGISTERED' || d.current_status === 'COLLECTED');
    } else if (quickFilter === 'UNDER_REPAIR') {
      list = list.filter((d) => d.current_status === 'UNDER_REPAIR');
    } else if (quickFilter === 'READY_DISPOSAL') {
      list = list.filter((d) => d.current_status === 'READY_FOR_DISPOSAL');
    } else if (quickFilter === 'RECYCLED') {
      list = list.filter((d) => d.current_status === 'RECYCLED' || d.current_status === 'SPECIAL_DISPOSAL');
    }

    if (sortBy === 'VALUE_DESC') {
      list.sort((a, b) => parseFloat(b.estimated_value || 0) - parseFloat(a.estimated_value || 0));
    } else if (sortBy === 'CONDITION_ASC') {
      list.sort((a, b) => parseInt(a.condition_score || 0, 10) - parseInt(b.condition_score || 0, 10));
    } else if (sortBy === 'ID_ASC') {
      list.sort((a, b) => String(a.device_id).localeCompare(String(b.device_id)));
    }
    return list;
  }, [devices, quickFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(processedDevices.length / PAGE_SIZE));
  const pagedDevices = processedDevices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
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
        >
          <PlusCircle size={16} />
          <span>Register New Device</span>
        </button>
      </div>

      {/* Quick Filter Chips */}
      <div className="chip-row">
        {[
          { id: 'ALL', label: 'All Equipment' },
          { id: 'HAZARDOUS', label: 'Hazardous Only' },
          { id: 'AWAITING_INSPECTION', label: 'Awaiting Inspection' },
          { id: 'UNDER_REPAIR', label: 'Under Repair' },
          { id: 'READY_DISPOSAL', label: 'Ready for Disposal' },
          { id: 'RECYCLED', label: 'Certified Disposed' },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            className={`filter-chip ${quickFilter === chip.id ? 'active' : ''}`}
            onClick={() => setQuickFilter(chip.id)}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: '10px' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search Device ID, Serial #, Brand, Model..."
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

          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="NEWEST">Sort: Newest</option>
            <option value="ID_ASC">Sort: Device ID</option>
            <option value="VALUE_DESC">Sort: Highest Value</option>
            <option value="CONDITION_ASC">Sort: Lowest Condition</option>
          </select>
        </div>
      </div>

      {/* Devices Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Registered Assets ({processedDevices.length})</h3>
          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            {loading ? 'Querying...' : `Page ${page} of ${totalPages}`}
          </span>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Brand &amp; Model</th>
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
              {pagedDevices.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    No devices matched your query filters.
                  </td>
                </tr>
              ) : (
                pagedDevices.map((dev) => (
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
                        <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 600 }}>{dev.condition_score}/10</span>
                      </div>
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>
                      ₹{parseFloat(dev.estimated_value || 0).toLocaleString('en-IN')}
                    </td>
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

        {/* Pagination */}
        {processedDevices.length > PAGE_SIZE && (
          <div className="pagination-bar">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, processedDevices.length)} of {processedDevices.length} assets
            </span>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>
              <span style={{ fontWeight: 700, padding: '0 6px' }}>
                {page} / {totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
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
