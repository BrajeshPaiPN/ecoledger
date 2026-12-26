import React, { useState, useEffect, useMemo } from 'react';
import { deviceAPI, departmentAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import { TableSkeleton } from '../components/Skeleton';
import Modal from '../components/Modal';
import {
  Search,
  PlusCircle,
  QrCode,
  FileText,
  Download,
  Printer,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';

const PAGE_SIZE = 12;

export default function DeviceRegistry({ setActivePage, setSelectedDeviceId }) {
  const [devices, setDevices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [quickFilter, setQuickFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('NEWEST');
  const [page, setPage] = useState(1);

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

  const chipCounts = useMemo(
    () => ({
      ALL: devices.length,
      HAZARDOUS: devices.filter((d) => Boolean(d.hazardous)).length,
      AWAITING_INSPECTION: devices.filter((d) => d.current_status === 'REGISTERED' || d.current_status === 'COLLECTED').length,
      UNDER_REPAIR: devices.filter((d) => d.current_status === 'UNDER_REPAIR').length,
      READY_DISPOSAL: devices.filter((d) => d.current_status === 'READY_FOR_DISPOSAL').length,
      RECYCLED: devices.filter((d) => d.current_status === 'RECYCLED' || d.current_status === 'SPECIAL_DISPOSAL').length,
    }),
    [devices]
  );

  const processedDevices = useMemo(() => {
    let list = [...devices];
    if (quickFilter === 'HAZARDOUS') list = list.filter((d) => Boolean(d.hazardous));
    else if (quickFilter === 'AWAITING_INSPECTION') list = list.filter((d) => d.current_status === 'REGISTERED' || d.current_status === 'COLLECTED');
    else if (quickFilter === 'UNDER_REPAIR') list = list.filter((d) => d.current_status === 'UNDER_REPAIR');
    else if (quickFilter === 'READY_DISPOSAL') list = list.filter((d) => d.current_status === 'READY_FOR_DISPOSAL');
    else if (quickFilter === 'RECYCLED') list = list.filter((d) => d.current_status === 'RECYCLED' || d.current_status === 'SPECIAL_DISPOSAL');

    if (sortBy === 'VALUE_DESC') list.sort((a, b) => parseFloat(b.estimated_value || 0) - parseFloat(a.estimated_value || 0));
    else if (sortBy === 'CONDITION_ASC') list.sort((a, b) => parseInt(a.condition_score || 0, 10) - parseInt(b.condition_score || 0, 10));
    else if (sortBy === 'ID_ASC') list.sort((a, b) => String(a.device_id).localeCompare(String(b.device_id)));
    return list;
  }, [devices, quickFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(processedDevices.length / PAGE_SIZE));
  const pagedDevices = processedDevices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDownloadQr = (dev) => {
    const link = document.createElement('a');
    link.href = dev.qr_code;
    link.download = `${dev.device_id}_QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--navy-900)', letterSpacing: '-0.02em' }}>
            Institutional Equipment Registry
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Unified hardware catalog with unique IDs, downloadable QR labels, and full lifecycle traceability.
          </p>
        </div>
        <button onClick={() => setActivePage('register-device')} className="btn btn-primary">
          <PlusCircle size={16} />
          <span>Register New Device</span>
        </button>
      </div>

      {/* Quick Filter Chips with Live Counts */}
      <div className="chip-row">
        {[
          { id: 'ALL', label: 'All Equipment' },
          { id: 'HAZARDOUS', label: 'Hazardous Only' },
          { id: 'AWAITING_INSPECTION', label: 'Awaiting Inspection' },
          { id: 'UNDER_REPAIR', label: 'Under Repair' },
          { id: 'READY_DISPOSAL', label: 'Ready for Disposal' },
          { id: 'RECYCLED', label: 'Certified Disposed' },
        ].map((chip) => {
          const active = quickFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              className={`filter-chip ${active ? 'active' : ''}`}
              onClick={() => setQuickFilter(chip.id)}
            >
              <span>{chip.label}</span>
              <span
                className="tabular-nums"
                style={{
                  background: active ? 'rgba(255,255,255,0.18)' : 'var(--surface-subtle)',
                  color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  padding: '1px 6px',
                  borderRadius: '999px',
                  fontSize: '0.7rem',
                }}
              >
                {chipCounts[chip.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="card" style={{ padding: '14px 16px', marginBottom: '18px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: '10px' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search Device ID, Serial #, Brand, Model…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '36px' }}
            />
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '11px', color: '#94A3B8' }} />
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

      {/* Table Card */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '18px 22px 14px', marginBottom: 0 }}>
          <h3 className="card-title">Registered Assets ({processedDevices.length})</h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div style={{ padding: '0 22px 22px' }}>
            <TableSkeleton rows={7} />
          </div>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Device ID</th>
                  <th>Equipment</th>
                  <th>Department</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Condition</th>
                  <th>Valuation</th>
                  <th>Safety</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedDevices.length === 0 ? (
                  <tr>
                    <td colSpan="9" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                      No devices matched your query filters.
                    </td>
                  </tr>
                ) : (
                  pagedDevices.map((dev) => (
                    <tr key={dev.device_id}>
                      <td>
                        <span className="code-hash" style={{ fontWeight: 700 }}>{dev.device_id}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{dev.brand} {dev.model}</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          S/N: {dev.serial_number}
                        </div>
                      </td>
                      <td>{dev.dept_name}</td>
                      <td>{dev.category}</td>
                      <td><StatusBadge status={dev.current_status} /></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ width: '48px', height: '6px', background: 'var(--border)', borderRadius: '999px', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${(dev.condition_score / 10) * 100}%`,
                                height: '100%',
                                background: dev.condition_score >= 7 ? '#10B981' : dev.condition_score >= 4 ? '#F59E0B' : '#EF4444',
                                borderRadius: '999px',
                              }}
                            />
                          </div>
                          <span className="tabular-nums" style={{ fontSize: '0.78rem', fontWeight: 700 }}>{dev.condition_score}/10</span>
                        </div>
                      </td>
                      <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        ₹{parseFloat(dev.estimated_value || 0).toLocaleString('en-IN')}
                      </td>
                      <td>
                        {dev.hazardous ? (
                          <span className="badge badge-special-disposal">
                            <AlertTriangle size={11} />
                            <span>HAZARD</span>
                          </span>
                        ) : (
                          <span style={{ color: '#94A3B8', fontSize: '0.76rem' }}>Standard</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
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
        )}

        {processedDevices.length > PAGE_SIZE && (
          <div className="pagination-bar" style={{ padding: '14px 22px' }}>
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
              <span className="tabular-nums" style={{ fontWeight: 700, padding: '0 8px' }}>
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
          <div style={{ textAlign: 'center' }}>
            <div style={{ background: 'var(--surface-subtle)', border: '2px dashed var(--border-strong)', borderRadius: '14px', padding: '22px', display: 'inline-block', marginBottom: '16px' }}>
              <img
                src={qrModalDevice.qr_code}
                alt={`QR for ${qrModalDevice.device_id}`}
                style={{ width: '185px', height: '185px', display: 'block', margin: '0 auto', borderRadius: '8px', background: '#FFFFFF', padding: '6px' }}
              />
              <div style={{ marginTop: '12px', fontWeight: 800, fontFamily: 'var(--font-mono)', fontSize: '1.05rem', color: 'var(--text-main)' }}>
                {qrModalDevice.device_id}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {qrModalDevice.brand} {qrModalDevice.model}
              </div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
                S/N: {qrModalDevice.serial_number}
              </div>
            </div>

            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '18px' }}>
              Attach this scannable asset tag directly to the physical hardware during intake.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
              <button type="button" onClick={() => handleDownloadQr(qrModalDevice)} className="btn btn-primary">
                <Download size={14} />
                <span>Download PNG</span>
              </button>
              <button type="button" onClick={() => window.print()} className="btn btn-secondary">
                <Printer size={14} />
                <span>Print Label</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
