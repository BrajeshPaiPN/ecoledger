import React, { useState, useEffect } from 'react';
import { reportAPI, deviceAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import {
  Cpu,
  Clock,
  Wrench,
  HeartHandshake,
  Recycle,
  AlertTriangle,
  ShieldCheck,
  Coins,
  ArrowUpRight,
  PlusCircle,
  FileSearch,
} from 'lucide-react';

export default function Dashboard({ setActivePage, setSelectedDeviceId }) {
  const [data, setData] = useState(null);
  const [recentDevices, setRecentDevices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [sumRes, devRes] = await Promise.all([
        reportAPI.getSummary(),
        deviceAPI.list({}),
      ]);
      if (sumRes.data.success) {
        setData(sumRes.data);
      }
      if (devRes.data.success) {
        setRecentDevices(devRes.data.devices.slice(0, 6));
      }
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
        <p>Loading institutional e-waste metrics...</p>
      </div>
    );
  }

  const { summary, distributions } = data;

  return (
    <div>
      {/* Top Banner Alert / Quick Summary */}
      <div style={{ background: 'linear-gradient(135deg, #0B192C, #1E3E62)', color: '#FFFFFF', padding: '24px', borderRadius: '14px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 4px 20px rgba(11, 25, 44, 0.15)' }}>
        <div>
          <span style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#34D399', fontWeight: 700 }}>
            Institutional Compliance & Traceability
          </span>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: '4px 0 6px' }}>
            EcoLedger Central Command Console
          </h2>
          <p style={{ fontSize: '0.86rem', color: '#CBD5E1', maxWidth: '640px' }}>
            Multi-store architecture: MySQL for BCNF normalized transactions, MongoDB for heterogeneous technical diagnostics, and Polygon testnet for tamper-evident disposal proofs.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => setActivePage('register-device')}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <PlusCircle size={16} />
            <span>Register Equipment</span>
          </button>
          <button
            onClick={() => setActivePage('certificates')}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <ShieldCheck size={16} />
            <span>Verify Certificate</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid-cols-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <Cpu size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Devices</h3>
            <p>{summary.totalDevices}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <h3>Awaiting Inspection</h3>
            <p>{summary.awaitingInspection}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}>
            <Wrench size={24} />
          </div>
          <div className="stat-content">
            <h3>Active Repairs</h3>
            <p>{summary.underRepair}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
            <ShieldCheck size={24} />
          </div>
          <div className="stat-content">
            <h3>Polygon Anchored</h3>
            <p>{summary.blockchainVerifiedCount}</p>
          </div>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid-cols-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#EDE9FE', color: '#7C3AED' }}>
            <HeartHandshake size={24} />
          </div>
          <div className="stat-content">
            <h3>Donated to Outreach</h3>
            <p>{summary.donated}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#CCFBF1', color: '#0F766E' }}>
            <Recycle size={24} />
          </div>
          <div className="stat-content">
            <h3>Certified Recycled</h3>
            <p>{summary.recycled}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FFE4E6', color: '#E11D48' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <h3>Special Disposal</h3>
            <p>{summary.specialDisposal}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#F1F5F9', color: '#334155' }}>
            <Coins size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Asset Value</h3>
            <p style={{ fontSize: '1.25rem' }}>Rs. {(summary.totalAssetValue || 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Charts & Insights */}
      <div className="grid-cols-2">
        {/* Recommendation Engine Distribution */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recommendation Engine Outcomes</h3>
            <button
              onClick={() => setActivePage('recommendations')}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>Explain Rules</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {Object.entries(distributions.recommendations || {}).map(([action, count]) => {
              const total = summary.totalDevices || 1;
              const pct = Math.round((count / total) * 100);
              let barColor = '#3B82F6';
              if (action === 'REUSE') barColor = '#10B981';
              if (action === 'REPAIR') barColor = '#3B82F6';
              if (action === 'REFURBISH') barColor = '#8B5CF6';
              if (action === 'DONATE') barColor = '#F59E0B';
              if (action === 'RECYCLE') barColor = '#14B8A6';
              if (action === 'SPECIAL DISPOSAL') barColor = '#EF4444';

              return (
                <div key={action}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                    <span>{action}</span>
                    <span style={{ color: '#64748B' }}>{count} devices ({pct}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(pct, 4)}%`, height: '100%', background: barColor, borderRadius: '4px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Department Inventory Breakdown */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Department Device Holdings</h3>
            <button
              onClick={() => setActivePage('departments')}
              className="btn btn-secondary btn-sm"
              style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <span>Manage</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {Object.entries(distributions.department || {}).map(([dept, count]) => {
              const total = summary.totalDevices || 1;
              const pct = Math.round((count / total) * 100);

              return (
                <div key={dept}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, marginBottom: '4px' }}>
                    <span>{dept}</span>
                    <span style={{ color: '#64748B' }}>{count} devices ({pct}%)</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: '#F1F5F9', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(pct, 4)}%`, height: '100%', background: '#1E3E62', borderRadius: '4px' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Devices Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Equipment Inventory</h3>
          <button
            onClick={() => setActivePage('devices')}
            className="btn btn-secondary btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <span>View All Devices</span>
            <ArrowUpRight size={14} />
          </button>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Brand & Model</th>
                <th>Department</th>
                <th>Category</th>
                <th>Lifecycle Status</th>
                <th>Estimated Value</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {recentDevices.map((dev) => (
                <tr key={dev.device_id}>
                  <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>{dev.device_id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{dev.brand} {dev.model}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>S/N: {dev.serial_number}</div>
                  </td>
                  <td>{dev.dept_name}</td>
                  <td>{dev.category}</td>
                  <td><StatusBadge status={dev.current_status} /></td>
                  <td style={{ fontWeight: 600 }}>Rs. {parseFloat(dev.estimated_value || 0).toLocaleString()}</td>
                  <td>
                    <button
                      onClick={() => {
                        setSelectedDeviceId(dev.device_id);
                        setActivePage('device-details');
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                    >
                      <FileSearch size={14} />
                      <span>Details</span>
                    </button>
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
