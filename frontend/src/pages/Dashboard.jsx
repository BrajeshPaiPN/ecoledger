import React, { useState, useEffect } from 'react';
import { reportAPI, deviceAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import {
  DonutChart,
  TrendAreaChart,
  HorizontalBarChart,
  BenchmarkGauge,
} from '../components/Charts';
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
  Leaf,
  Trees,
  Sparkles,
  Database,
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
        setRecentDevices(devRes.data.devices.slice(0, 7));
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
        <p>Loading institutional e-waste metrics &amp; ESG telemetry...</p>
      </div>
    );
  }

  const { summary, distributions, esgMetrics, monthlyTrends, departmentScorecard, globalBenchmarks } = data;

  const recoColors = {
    REUSE: '#10B981',
    REPAIR: '#2563EB',
    REFURBISH: '#8B5CF6',
    DONATE: '#F59E0B',
    RECYCLE: '#14B8A6',
    'SPECIAL DISPOSAL': '#EF4444',
  };

  const recoChartData = Object.entries(distributions.recommendations || {}).map(([label, value]) => ({
    label,
    value,
    color: recoColors[label] || '#3B82F6',
  }));

  const deptBarItems = (departmentScorecard || []).slice(0, 6).map((dp) => ({
    label: dp.dept_name,
    value: dp.totalDevices,
    extra: `₹${Math.round(dp.totalAssetValue / 1000)}k`,
    color: '#1E3E62',
  }));

  return (
    <div>
      {/* Top Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0B192C 0%, #1E3E62 65%, #065F46 100%)',
          color: '#FFFFFF',
          padding: '24px',
          borderRadius: '14px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          boxShadow: '0 4px 20px rgba(11, 25, 44, 0.15)',
        }}
      >
        <div>
          <span style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#34D399', fontWeight: 700 }}>
            Institutional Compliance, ESG &amp; Traceability
          </span>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: '4px 0 6px' }}>
            EcoLedger Central Command Console
          </h2>
          <p style={{ fontSize: '0.86rem', color: '#CBD5E1', maxWidth: '660px' }}>
            Hybrid multi-store architecture: MySQL 8.0 BCNF normalized transactions (15 tables, 3 views), MongoDB technical diagnostics, and Polygon Amoy tamper-evident disposal proofs.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setActivePage('register-device')}
            className="btn btn-primary"
          >
            <PlusCircle size={16} />
            <span>Register Equipment</span>
          </button>
          <button
            onClick={() => setActivePage('dbms-explorer')}
            className="btn btn-secondary"
          >
            <Database size={16} />
            <span>SQL Explorer</span>
          </button>
          <button
            onClick={() => setActivePage('certificates')}
            className="btn btn-secondary"
          >
            <ShieldCheck size={16} />
            <span>Verify Certificate</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid-cols-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            <Cpu size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Devices</h3>
            <p className="tabular-nums">{summary.totalDevices}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}>
            <Clock size={24} />
          </div>
          <div className="stat-content">
            <h3>Awaiting Inspection</h3>
            <p className="tabular-nums">{summary.awaitingInspection}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}>
            <Wrench size={24} />
          </div>
          <div className="stat-content">
            <h3>Active Repairs</h3>
            <p className="tabular-nums">{summary.underRepair}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
            <ShieldCheck size={24} />
          </div>
          <div className="stat-content">
            <h3>Polygon Anchored</h3>
            <p className="tabular-nums">{summary.blockchainVerifiedCount}</p>
          </div>
        </div>
      </div>

      {/* Secondary KPI Grid */}
      <div className="grid-cols-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#EDE9FE', color: '#7C3AED' }}>
            <HeartHandshake size={24} />
          </div>
          <div className="stat-content">
            <h3>Donated to Outreach</h3>
            <p className="tabular-nums">{summary.donated}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#CCFBF1', color: '#0F766E' }}>
            <Recycle size={24} />
          </div>
          <div className="stat-content">
            <h3>Certified Recycled</h3>
            <p className="tabular-nums">{summary.recycled}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#FFE4E6', color: '#E11D48' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <h3>Special Disposal</h3>
            <p className="tabular-nums">{summary.specialDisposal}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#F1F5F9', color: '#334155' }}>
            <Coins size={24} />
          </div>
          <div className="stat-content">
            <h3>Total Asset Value</h3>
            <p className="tabular-nums" style={{ fontSize: '1.25rem' }}>
              ₹{(summary.totalAssetValue || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>
      </div>

      {/* ESG & Urban Mining Impact Section */}
      {esgMetrics && (
        <div className="card" style={{ border: '1px solid #A7F3D0', background: 'linear-gradient(180deg, #FFFFFF 0%, #F0FDF4 100%)' }}>
          <div className="card-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Leaf size={20} color="#059669" />
              <div>
                <h3 className="card-title">ESG, Circular Economy &amp; Urban Mining Impact</h3>
                <p style={{ fontSize: '0.76rem', color: '#64748B' }}>
                  Calibrated against {globalBenchmarks?.source || 'UN Global E-waste Monitor 2024 & CPCB Rules 2022'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActivePage('reports')}
              className="btn btn-secondary btn-sm"
            >
              <span>Full ESG Compliance Report</span>
              <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="grid-cols-4" style={{ marginBottom: '16px' }}>
            <div style={{ background: '#FFFFFF', border: '1px solid #D1FAE5', borderRadius: '10px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#047857' }}>
                <Trees size={15} />
                <span>CO₂e EMISSIONS AVOIDED</span>
              </div>
              <div className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0B192C', marginTop: '4px' }}>
                {esgMetrics.co2AvoidedKg.toLocaleString('en-IN')} kg
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                ≈ {esgMetrics.treesEquivalent} mature trees/year
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #D1FAE5', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0F766E' }}>
                E-WASTE DIVERTED MASS
              </div>
              <div className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0B192C', marginTop: '4px' }}>
                {esgMetrics.divertedWeightKg} / {esgMetrics.totalEwasteWeightKg} kg
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                {esgMetrics.diversionRatePct}% circular outcome rate
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #D1FAE5', borderRadius: '10px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#B45309' }}>
                <Sparkles size={15} />
                <span>PRECIOUS METALS RECOVERED</span>
              </div>
              <div className="tabular-nums" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0B192C', marginTop: '6px' }}>
                Au {esgMetrics.metalsRecovered.goldGrams}g • Ag {esgMetrics.metalsRecovered.silverGrams}g
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                Cu {esgMetrics.metalsRecovered.copperKg}kg • Value ₹{esgMetrics.metalsRecovered.estimatedMaterialValueINR.toLocaleString('en-IN')}
              </div>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #D1FAE5', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#2563EB' }}>
                REPAIR COST AVOIDANCE
              </div>
              <div className="tabular-nums" style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0B192C', marginTop: '4px' }}>
                ₹{esgMetrics.repairSavingsINR.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                Net value retained vs replacement
              </div>
            </div>
          </div>

          <BenchmarkGauge
            institutionalRate={esgMetrics.diversionRatePct}
            globalRate={globalBenchmarks?.globalFormalRecyclingRatePct || 22.3}
            cpcbTarget={globalBenchmarks?.indiaEprTargetFY26Pct || 70.0}
          />
        </div>
      )}

      {/* 12-Month Trend Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">12-Month Institutional E-Waste Lifecycle Trend</h3>
            <p style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Hover over any month (Dec 2025 – Nov 2026) to inspect intake, repairs, donations, and certified disposals.
            </p>
          </div>
        </div>
        <TrendAreaChart data={monthlyTrends || []} />
      </div>

      {/* Two Column Charts: Recommendation Donut + Department Bar */}
      <div className="grid-cols-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recommendation Engine Outcomes</h3>
            <button
              onClick={() => setActivePage('recommendations')}
              className="btn btn-secondary btn-sm"
            >
              <span>Explain Rules</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
          <DonutChart data={recoChartData} centerLabel="Evaluated" />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Top Department Device Holdings</h3>
            <button
              onClick={() => setActivePage('departments')}
              className="btn btn-secondary btn-sm"
            >
              <span>Manage</span>
              <ArrowUpRight size={14} />
            </button>
          </div>
          <HorizontalBarChart items={deptBarItems} valueSuffix="units" />
        </div>
      </div>

      {/* Recent Devices Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Equipment Inventory</h3>
          <button
            onClick={() => setActivePage('devices')}
            className="btn btn-secondary btn-sm"
          >
            <span>View All {summary.totalDevices} Devices</span>
            <ArrowUpRight size={14} />
          </button>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Brand &amp; Model</th>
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
                  <td className="tabular-nums" style={{ fontWeight: 600 }}>
                    ₹{parseFloat(dev.estimated_value || 0).toLocaleString('en-IN')}
                  </td>
                  <td>
                    <button
                      onClick={() => {
                        setSelectedDeviceId(dev.device_id);
                        setActivePage('device-details');
                      }}
                      className="btn btn-secondary btn-sm"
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
