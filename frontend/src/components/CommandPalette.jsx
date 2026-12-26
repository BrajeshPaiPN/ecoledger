import React, { useState, useEffect, useMemo } from 'react';
import { deviceAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './Badge';
import {
  Search,
  LayoutDashboard,
  Cpu,
  PlusCircle,
  ClipboardCheck,
  Sparkles,
  Wrench,
  ArrowRightLeft,
  HeartHandshake,
  Recycle,
  Trash2,
  FileCheck2,
  BarChart3,
  Database,
  Users,
  Building2,
  CornerDownLeft,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Executive Dashboard', group: 'Pages', Icon: LayoutDashboard },
  { id: 'devices', label: 'Device Registry', group: 'Pages', Icon: Cpu },
  { id: 'register-device', label: 'Register Equipment', group: 'Pages', Icon: PlusCircle, roles: ['ADMIN', 'TECHNICIAN'] },
  { id: 'inspection', label: 'Technical Inspection', group: 'Pages', Icon: ClipboardCheck, roles: ['ADMIN', 'TECHNICIAN'] },
  { id: 'recommendations', label: 'Disposal Engine & Simulator', group: 'Pages', Icon: Sparkles },
  { id: 'repairs', label: 'Repair & Overhaul', group: 'Pages', Icon: Wrench },
  { id: 'transfers', label: 'Custody Transfers', group: 'Pages', Icon: ArrowRightLeft },
  { id: 'donations', label: 'Community Donations', group: 'Pages', Icon: HeartHandshake },
  { id: 'recyclers', label: 'Authorized Recyclers', group: 'Pages', Icon: Recycle },
  { id: 'disposals', label: 'Disposal & Recycling', group: 'Pages', Icon: Trash2 },
  { id: 'certificates', label: 'Blockchain Certificates', group: 'Pages', Icon: FileCheck2 },
  { id: 'reports', label: 'Reports & ESG Analytics', group: 'Pages', Icon: BarChart3 },
  { id: 'dbms-explorer', label: 'DBMS & SQL Explorer', group: 'Pages', Icon: Database },
  { id: 'users', label: 'User Accounts & RBAC', group: 'Pages', Icon: Users, roles: ['ADMIN'] },
  { id: 'departments', label: 'Departments', group: 'Pages', Icon: Building2, roles: ['ADMIN'] },
];

export default function CommandPalette({ isOpen, onClose, setActivePage, setSelectedDeviceId }) {
  const { hasRole } = useAuth();
  const [query, setQuery] = useState('');
  const [devices, setDevices] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    if (devices.length === 0) {
      deviceAPI
        .list({})
        .then((res) => {
          if (res.data?.success) setDevices(res.data.devices || []);
        })
        .catch(() => {});
    }
  }, [isOpen, devices.length]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = NAV_ITEMS.filter((item) => {
      if (item.roles && !hasRole(...item.roles)) return false;
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.id.toLowerCase().includes(q);
    }).map((item) => ({ type: 'page', ...item }));

    const matchedDevices = devices
      .filter((d) => {
        if (!q) return false;
        return (
          String(d.device_id).toLowerCase().includes(q) ||
          String(d.brand).toLowerCase().includes(q) ||
          String(d.model).toLowerCase().includes(q) ||
          String(d.serial_number).toLowerCase().includes(q) ||
          String(d.dept_name).toLowerCase().includes(q) ||
          String(d.current_status).toLowerCase().includes(q)
        );
      })
      .slice(0, 7)
      .map((d) => ({
        type: 'device',
        id: d.device_id,
        label: `${d.brand} ${d.model}`,
        subtitle: `${d.device_id} • ${d.dept_name}`,
        status: d.current_status,
      }));

    if (!q) return pages.slice(0, 9);
    return [...matchedDevices, ...pages].slice(0, 12);
  }, [query, devices, hasRole]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const triggerItem = (item) => {
    if (!item) return;
    if (item.type === 'device') {
      setSelectedDeviceId(item.id);
      setActivePage('device-details');
    } else {
      setActivePage(item.id);
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        triggerItem(results[activeIndex]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, results, activeIndex]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ alignItems: 'flex-start', paddingTop: '10vh' }}>
      <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search devices (e.g. Dell, DEV-2026-0006) or jump to page..."
            style={{ border: 'none', boxShadow: 'none', padding: '4px 0', fontSize: '0.92rem', background: 'transparent' }}
          />
          <button type="button" onClick={onClose} className="btn-icon" aria-label="Close search">
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '10px' }}>
          {results.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)', fontSize: '0.86rem' }}>
              No matching pages or devices found for “{query}”.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.type === 'device' ? Cpu : item.Icon;
              return (
                <div
                  key={`${item.type}-${item.id}`}
                  className={`cmd-item ${idx === activeIndex ? 'selected' : ''}`}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => triggerItem(item)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: item.type === 'device' ? 'rgba(16, 185, 129, 0.14)' : 'var(--surface-subtle)',
                        color: item.type === 'device' ? '#10B981' : 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.855rem', fontWeight: 600, color: 'var(--text-main)' }}>{item.label}</div>
                      {item.subtitle && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {item.status && <StatusBadge status={item.status} />}
                    {idx === activeIndex && <CornerDownLeft size={14} color="#10B981" />}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', borderTop: '1px solid var(--border-subtle)', background: 'var(--surface-subtle)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          <span>↑↓ Navigate • ↵ Open • Esc Close</span>
          <span>EcoLedger Quick Search</span>
        </div>
      </div>
    </div>
  );
}
