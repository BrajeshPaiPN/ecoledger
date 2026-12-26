import React, { useState, useEffect } from 'react';
import { reportAPI, departmentAPI, deviceAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/Badge';
import { TableSkeleton } from '../components/Skeleton';
import { DonutChart, TrendAreaChart } from '../components/Charts';
import { Download, Printer, FileJson, Leaf } from 'lucide-react';

export default function ReportsAnalytics() {
  const toast = useToast();
  const [reportData, setReportData] = useState([]);
  const [summary, setSummary] = useState(null);
  const [esgReport, setEsgReport] = useState(null);
  const [distributions, setDistributions] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [department, setDepartment] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [department, category, status, startDate, endDate]);

  const fetchInitialData = async () => {
    try {
      const [sumRes, esgRes, deptRes, typeRes] = await Promise.all([
        reportAPI.getSummary(),
        reportAPI.getEsgReport(),
        departmentAPI.list(),
        deviceAPI.getTypes(),
      ]);
      if (sumRes.data.success) {
        setSummary(sumRes.data.summary);
        setDistributions(sumRes.data.distributions);
      }
      if (esgRes.data.success) setEsgReport(esgRes.data);
      if (deptRes.data.success) setDepartments(deptRes.data.departments);
      if (typeRes.data.success) setTypes(typeRes.data.deviceTypes);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchReport = async () => {
    try {
      setLoading(true);
      const res = await reportAPI.getLifecycleReport({
        department,
        category,
        status,
        startDate,
        endDate,
      });
      if (res.data.success) {
        setReportData(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (reportData.length === 0) return;

    const headers = ['Device ID', 'Serial Number', 'Brand', 'Model', 'Category', 'Department', 'Status', 'Condition', 'Estimated Value (INR)', 'Recommendation', 'Certificate Ref'];
    const rows = reportData.map((d) => [
      d.device_id,
      d.serial_number,
      d.brand,
      d.model,
      d.category,
      d.dept_name,
      d.current_status,
      `${d.condition_score}/10`,
      d.estimated_value,
      d.recommendation || 'N/A',
      d.certificate_number || 'N/A',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.map((x) => `"${x}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ecoledger_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${reportData.length} records to CSV`);
  };

  const handleExportJSON = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      summary,
      esgMetrics: esgReport?.esgMetrics || null,
      categoryCompliance: esgReport?.categoryCompliance || [],
      departmentScorecard: esgReport?.departmentScorecard || [],
      records: reportData,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecoledger_audit_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Exported full ESG compliance audit to JSON');
  };

  const categoryDonutData = Object.entries(distributions?.category || {}).map(([label, value]) => ({
    label,
    value,
  }));

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Institutional Lifecycle Analytics &amp; CPCB Compliance Reporting
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Disposition metrics, CPCB Schedule I EEE category recovery breakdown, department circularity scorecard, and audit exports.
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={() => window.print()} className="btn btn-secondary">
            <Printer size={16} />
            <span>Print Report</span>
          </button>
          <button onClick={handleExportJSON} className="btn btn-secondary">
            <FileJson size={16} />
            <span>Export JSON</span>
          </button>
          <button onClick={handleExportCSV} className="btn btn-primary">
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      {summary && (
        <div className="grid-cols-4" style={{ marginBottom: '20px' }}>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL ASSETS</div>
            <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>{summary.totalDevices}</div>
          </div>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>REPAIRED / REFURBISHED</div>
            <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10B981' }}>{summary.repaired}</div>
          </div>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>DONATED TO OUTREACH</div>
            <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#8B5CF6' }}>{summary.donated}</div>
          </div>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>RECYCLED &amp; CERTIFIED</div>
            <div className="tabular-nums" style={{ fontSize: '1.5rem', fontWeight: 800, color: '#14B8A6' }}>
              {summary.recycled + summary.specialDisposal}
            </div>
          </div>
        </div>
      )}

      {/* Visual Analytics Row */}
      {esgReport && (
        <div className="grid-cols-2">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Hardware Category Distribution</h3>
            </div>
            <DonutChart data={categoryDonutData} centerLabel="Total Units" />
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">12-Month Lifecycle Throughput</h3>
            </div>
            <TrendAreaChart data={esgReport.monthlyTrends || []} height={210} />
          </div>
        </div>
      )}

      {/* CPCB Schedule I EEE & Urban Mining Table */}
      {esgReport?.categoryCompliance && (
        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Leaf size={18} color="#059669" />
              <h3 className="card-title">CPCB Schedule I EEE &amp; Urban Mining Recovery Breakdown</h3>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              E-Waste (Management) Rules, 2022
            </span>
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>CPCB Code</th>
                  <th>Equipment Category</th>
                  <th>Units</th>
                  <th>Diverted</th>
                  <th>Mass (kg)</th>
                  <th>CO₂e Saved (kg)</th>
                  <th>Gold (g)</th>
                  <th>Silver (g)</th>
                  <th>Copper (kg)</th>
                  <th>Recovery Value</th>
                </tr>
              </thead>
              <tbody>
                {esgReport.categoryCompliance.map((row) => (
                  <tr key={row.type_id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#047857' }}>{row.cpcbCode}</td>
                    <td style={{ fontWeight: 600 }}>{row.category}</td>
                    <td className="tabular-nums">{row.totalUnits}</td>
                    <td className="tabular-nums">{row.divertedUnits}</td>
                    <td className="tabular-nums">{row.totalWeightKg}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700, color: '#059669' }}>{row.co2AvoidedKg}</td>
                    <td className="tabular-nums">{row.goldGrams}</td>
                    <td className="tabular-nums">{row.silverGrams}</td>
                    <td className="tabular-nums">{row.copperKg}</td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>₹{row.recoveryValueINR.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Department Circularity Scorecard */}
      {esgReport?.departmentScorecard && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Department Circularity &amp; ESG Scorecard</h3>
          </div>
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Location</th>
                  <th>Devices</th>
                  <th>Asset Value</th>
                  <th>Avg Condition</th>
                  <th>Hazardous</th>
                  <th>Circular Rate</th>
                  <th>CO₂e Avoided</th>
                </tr>
              </thead>
              <tbody>
                {esgReport.departmentScorecard.map((dp) => (
                  <tr key={dp.dept_id}>
                    <td style={{ fontWeight: 700 }}>{dp.dept_name}</td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{dp.building}</td>
                    <td className="tabular-nums" style={{ fontWeight: 700 }}>{dp.totalDevices}</td>
                    <td className="tabular-nums">₹{dp.totalAssetValue.toLocaleString('en-IN')}</td>
                    <td className="tabular-nums">{dp.avgCondition}/10</td>
                    <td className="tabular-nums">
                      {dp.hazardousCount > 0 ? (
                        <span style={{ background: '#FEE2E2', color: '#DC2626', padding: '2px 7px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: 700 }}>
                          {dp.hazardousCount}
                        </span>
                      ) : (
                        '0'
                      )}
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 700, color: dp.circularityRatePct >= 50 ? '#059669' : '#D97706' }}>
                      {dp.circularityRatePct}%
                    </td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>{dp.co2SavedKg} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Filter Header */}
      <div className="card no-print" style={{ padding: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Department</label>
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {types.map((t) => (
                <option key={t.type_id} value={t.type_id}>{t.category}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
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

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Filtered Results Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ padding: '18px 22px 14px', marginBottom: 0 }}>
          <h3 className="card-title">Filtered Equipment Audit Records ({reportData.length})</h3>
        </div>

        {loading ? (
          <div style={{ padding: '0 22px 22px' }}>
            <TableSkeleton rows={6} />
          </div>
        ) : (
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Brand &amp; Model</th>
                <th>Category</th>
                <th>Department</th>
                <th>Lifecycle Status</th>
                <th>Condition</th>
                <th>Valuation (INR)</th>
                <th>Recommendation</th>
                <th>Certificate</th>
              </tr>
            </thead>
            <tbody>
              {reportData.map((d) => (
                <tr key={d.device_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{d.device_id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{d.brand} {d.model}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>S/N: {d.serial_number}</div>
                  </td>
                  <td>{d.category}</td>
                  <td>{d.dept_name}</td>
                  <td><StatusBadge status={d.current_status} /></td>
                  <td className="tabular-nums">{d.condition_score}/10</td>
                  <td className="tabular-nums" style={{ fontWeight: 600 }}>₹{parseFloat(d.estimated_value || 0).toLocaleString('en-IN')}</td>
                  <td>
                    {d.recommendation ? (
                      <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#059669' }}>{d.recommendation}</span>
                    ) : (
                      <span style={{ color: '#94A3B8' }}>Pending</span>
                    )}
                  </td>
                  <td>
                    {d.certificate_number ? (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#047857', fontWeight: 700 }}>
                        {d.certificate_number}
                      </span>
                    ) : (
                      <span style={{ color: '#94A3B8', fontSize: '0.78rem' }}>None</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
}
