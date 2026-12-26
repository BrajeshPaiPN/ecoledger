import React, { useState, useEffect } from 'react';
import { reportAPI, deviceAPI, healthAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import { DashboardSkeleton } from '../components/Skeleton';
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
  ArrowRight,
} from 'lucide-react';

export default function Dashboard({ setActivePage, setSelectedDeviceId }) {
  const [data, setData] = useState(null);
  const [recentDevices, setRecentDevices] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const [sumRes, devRes, healthRes] = await Promise.all([
        reportAPI.getSummary(),
        deviceAPI.list({}),
        healthAPI.get().catch(() => ({ data: null })),
      ]);
      if (sumRes.data?.success) {
        setData(sumRes.data);
      } else {
        setError(sumRes.data?.error || 'Unable to load dashboard summary.');
      }
      if (devRes.data?.success) setRecentDevices(devRes.data.devices.slice(0, 7));
      if (healthRes?.data) setHealth(healthRes.data);
    } catch (err) {
      console.error('Error fetching dashboard:', err);
      setError(err.response?.data?.error || err.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !data) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '52px 24px', maxWidth: '520px', margin: '48px auto' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: 'rgba(239, 68, 68, 0.12)',
            color: '#DC2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <AlertTriangle size={24} />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
          Unable to load dashboard
        </h3>
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '20px' }}>
          {error || 'Dashboard summary data could not be retrieved from the server.'}
        </p>
        <button type="button" onClick={fetchDashboardData} className="btn btn-primary btn-sm">
          Retry
        </button>
      </div>
    );
  }

  const { summary, distributions, esgMetrics, monthlyTrends, departmentScorecard, globalBenchmarks } = data;

  const recoColors = {
    REUSE: '#10B981',
    REPAIR: '#2563EB',
    REFURBISH: '#7C3AED',
    DONATE: '#D97706',
    RECYCLE: '#0D9488',
    'SPECIAL DISPOSAL': '#E11D48',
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
  }));

  const isAmoyLive = health?.blockchainMode === 'LIVE_POLYGON_AMOY';
  const recycledTotal = (summary.recycled || 0) + (summary.specialDisposal || 0);
  const pipelineStages = [
    {
      label: 'Awaiting Inspection',
      count: summary.awaitingInspection || 0,
      color: '#D97706',
      page: 'devices',
      Icon: Clock,
    },
    {
      label: 'Active Repairs',
      count: summary.underRepair || 0,
      color: '#DC2626',
      page: 'repairs',
      Icon: Wrench,
    },
    {
      label: 'Community Donated',
      count: summary.donated || 0,
      color: '#7C3AED',
      page: 'donations',
      Icon: HeartHandshake,
    },
    {
      label: 'Recycled & Special',
      count: recycledTotal,
      color: '#10B981',
      page: 'disposals',
      Icon: Recycle,
    },
  ];
  const pipelineSum = Math.max(1, pipelineStages.reduce((a, s) => a + s.count, 0));
  const totalSafe = Math.max(1, summary.totalDevices || 1);

  return (
    <div>
      {/* Editorial Command Header */}
      <div className="cmd-header">
        <div>
          <div className="cmd-header-eyebrow">
            <span className={`live-dot ${isAmoyLive ? 'pulse' : ''}`} style={{ background: isAmoyLive ? '#10B981' : '#D97706' }} />
            <span>
              {isAmoyLive ? 'Polygon Amoy Live · Chain 80002' : 'Institutional Compliance & Traceability'}
            </span>
          </div>
          <h1 className="cmd-header-title">
            Institutional E-Waste <em>Command</em>
          </h1>
          <p className="cmd-header-sub">
            {summary.totalDevices} tracked electronic assets across {departmentScorecard?.length || 10} departments · 15 BCNF tables ·{' '}
            {summary.blockchainVerifiedCount} immutable on-chain disposal proofs.
          </p>
        </div>

        <div className="cmd-header-actions">
          <button onClick={() => setActivePage('dbms-explorer')} className="btn btn-secondary">
            <Database size={15} />
            <span>SQL Workbench</span>
          </button>
          <button onClick={() => setActivePage('certificates')} className="btn btn-secondary">
            <ShieldCheck size={15} />
            <span>Verify Proofs</span>
          </button>
          <button onClick={() => setActivePage('register-device')} className="btn btn-primary">
            <PlusCircle size={15} />
            <span>Register Equipment</span>
          </button>
        </div>
      </div>

      {/* 4 Architectural KPI Cards */}
      <div className="grid-cols-4">
        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Total Assets</span>
            <div className="kpi-icon-ring">
              <Cpu size={16} />
            </div>
          </div>
          <div className="kpi-value">{summary.totalDevices}</div>
          <span className="kpi-meta">{departmentScorecard?.length || 10} departments</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">Asset Valuation</span>
            <div className="kpi-icon-ring">
              <Coins size={16} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.6rem' }}>
            ₹{(summary.totalAssetValue || 0).toLocaleString('en-IN')}
          </div>
          <span className="kpi-meta">Residual portfolio</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">CO₂e Avoided</span>
            <div className="kpi-icon-ring" style={{ color: '#10B981' }}>
              <Trees size={16} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.6rem' }}>
            {(esgMetrics?.co2AvoidedKg || 0).toLocaleString('en-IN')} kg
          </div>
          <span className="kpi-meta emerald">≈ {esgMetrics?.treesEquivalent || 0} mature trees / yr</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-top">
            <span className="kpi-label">On-Chain Proofs</span>
            <div className="kpi-icon-ring" style={{ color: '#10B981' }}>
              <ShieldCheck size={16} />
            </div>
          </div>
          <div className="kpi-value">{summary.blockchainVerifiedCount}</div>
          <span className="kpi-meta emerald">{isAmoyLive ? 'Polygon Amoy' : 'EVM Registry'}</span>
        </div>
      </div>

      {/* Interactive Lifecycle Pipeline Ribbon */}
      <div className="pipeline-card">
        <div className="pipeline-header">
          <div>
            <h3 className="card-title">Active Lifecycle Pipeline</h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Proportional distribution across operational queues — click any stage to drill in.
            </p>
          </div>
          <button onClick={() => setActivePage('devices')} className="btn btn-ghost btn-sm">
            <span>Open Registry</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div className="pipeline-bar" role="presentation">
          {pipelineStages.map((stage) => {
            const pct = (stage.count / pipelineSum) * 100;
            return (
              <div
                key={stage.label}
                className="pipeline-segment"
                style={{ width: `${Math.max(pct, stage.count > 0 ? 4 : 0)}%`, background: stage.color }}
                title={`${stage.label}: ${stage.count} units`}
              />
            );
          })}
        </div>

        <div className="pipeline-stages">
          {pipelineStages.map((stage) => {
            const Icon = stage.Icon;
            const sharePct = Math.round((stage.count / totalSafe) * 100);
            return (
              <button
                key={stage.label}
                type="button"
                className="pipeline-stage-btn"
                onClick={() => setActivePage(stage.page)}
              >
                <div className="pipeline-stage-head">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: stage.color }} />
                    <span>{stage.label}</span>
                  </span>
                  <Icon size={14} style={{ color: 'var(--text-light)' }} />
                </div>
                <div className="pipeline-stage-count">
                  <span style={{ fontSize: '1.35rem', fontWeight: 700, letterSpacing: '-0.02em' }}>{stage.count}</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                    {sharePct}% of fleet
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Asymmetric Bento Analytics Grid: 12-Month Telemetry + Botanical Forest ESG Spotlight */}
      <div className="bento-analytics-grid">
        <div className="card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">12-Month Lifecycle Telemetry</h3>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Intake velocity vs circular outcomes (Dec 2025 – Nov 2026)
              </p>
            </div>
            <button onClick={() => setActivePage('reports')} className="btn btn-secondary btn-sm">
              <span>Reports</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
          <TrendAreaChart data={monthlyTrends || []} />
        </div>

        {/* Signature Deep Botanical Forest ESG Spotlight Card */}
        <div className="esg-spotlight-card">
          <div className="esg-spotlight-inner">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', fontSize: '0.66rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#6EE7B7', marginBottom: '6px' }}>
                  <Leaf size={12} />
                  <span>Circular Economy &amp; Urban Mining</span>
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.45rem', lineHeight: 1, letterSpacing: '-0.02em', color: '#FFFFFF' }}>
                  {(esgMetrics?.diversionRatePct ?? 0).toFixed(1)}%
                  <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.8rem', color: '#A7C0B5', fontWeight: 500, marginLeft: '8px' }}>
                    diversion rate
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('reports')}
                className="btn btn-sm"
                style={{
                  background: 'rgba(255,255,255,0.1)',
                  borderColor: 'rgba(255,255,255,0.18)',
                  color: '#FFFFFF',
                }}
              >
                <span>ESG Audit</span>
                <ArrowUpRight size={13} />
              </button>
            </div>

            {esgMetrics && (
              <>
                <BenchmarkGauge
                  variant="dark"
                  institutionalRate={esgMetrics.diversionRatePct}
                  globalRate={globalBenchmarks?.globalFormalRecyclingRatePct || 22.3}
                  cpcbTarget={globalBenchmarks?.indiaEprTargetFY26Pct || 70.0}
                />

                <div className="esg-glass-grid" style={{ marginTop: '14px' }}>
                  <div className="esg-glass-tile">
                    <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#94B8A9', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Diverted Mass
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.22rem', fontWeight: 700, color: '#FFFFFF', marginTop: '4px' }}>
                      {esgMetrics.divertedWeightKg} kg
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#A7C0B5' }}>
                      of {esgMetrics.totalEwasteWeightKg} kg total
                    </div>
                  </div>

                  <div className="esg-glass-tile">
                    <div style={{ fontSize: '0.65rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#94B8A9', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Repair Savings
                    </div>
                    <div className="tabular-nums" style={{ fontSize: '1.22rem', fontWeight: 700, color: '#6EE7B7', marginTop: '4px' }}>
                      ₹{esgMetrics.repairSavingsINR.toLocaleString('en-IN')}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#A7C0B5' }}>
                      vs replacement cost
                    </div>
                  </div>
                </div>

                <div className="esg-glass-tile" style={{ marginTop: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.65rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#FCD34D', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      <Sparkles size={12} />
                      Precious Metals Recovered
                    </span>
                    <span className="tabular-nums" style={{ fontSize: '0.76rem', fontWeight: 700, color: '#FFFFFF' }}>
                      ₹{esgMetrics.metalsRecovered.estimatedMaterialValueINR.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="tabular-nums" style={{ fontSize: '0.82rem', color: '#D1DFD8', marginTop: '6px', fontWeight: 500 }}>
                    Au {esgMetrics.metalsRecovered.goldGrams}g · Ag {esgMetrics.metalsRecovered.silverGrams}g · Cu {esgMetrics.metalsRecovered.copperKg} kg
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="esg-spotlight-inner" style={{ fontSize: '0.69rem', color: '#8FB0A2', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
            Calibrated against {globalBenchmarks?.source || 'UN Global E-waste Monitor 2024 & CPCB Rules 2022'}
          </div>
        </div>
      </div>

      {/* Two Column Insights Grid */}
      <div className="grid-cols-2">
        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Recommendation Outcomes</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Rule-engine disposition split
              </p>
            </div>
            <button onClick={() => setActivePage('recommendations')} className="btn btn-secondary btn-sm">
              <span>Explain Rules</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
          <DonutChart data={recoChartData} centerLabel="Evaluated" />
        </div>

        <div className="card" style={{ marginBottom: 0 }}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Department Holdings Leaderboard</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                Top academic &amp; lab inventories
              </p>
            </div>
            <button onClick={() => setActivePage('departments')} className="btn btn-secondary btn-sm">
              <span>Manage</span>
              <ArrowUpRight size={13} />
            </button>
          </div>
          <HorizontalBarChart items={deptBarItems} valueSuffix="units" />
        </div>
      </div>

      {/* Recent Equipment Ledger Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', marginTop: '22px' }}>
        <div className="card-header" style={{ padding: '20px 22px 14px', marginBottom: 0 }}>
          <div>
            <h3 className="card-title">Recent Equipment Ledger</h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Latest intake &amp; lifecycle activity across departments
            </p>
          </div>
          <button onClick={() => setActivePage('devices')} className="btn btn-secondary btn-sm">
            <span>View All {summary.totalDevices}</span>
            <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Equipment</th>
                <th>Department</th>
                <th>Category</th>
                <th>Lifecycle Status</th>
                <th>Valuation</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {recentDevices.map((dev) => (
                <tr key={dev.device_id}>
                  <td>
                    <span className="code-hash" style={{ fontWeight: 600 }}>{dev.device_id}</span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                      {dev.brand} {dev.model}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      S/N: {dev.serial_number}
                    </div>
                  </td>
                  <td>{dev.dept_name}</td>
                  <td>{dev.category}</td>
                  <td><StatusBadge status={dev.current_status} /></td>
                  <td className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                    ₹{parseFloat(dev.estimated_value || 0).toLocaleString('en-IN')}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={() => {
                        setSelectedDeviceId(dev.device_id);
                        setActivePage('device-details');
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      <FileSearch size={13} />
                      <span>Inspect</span>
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
