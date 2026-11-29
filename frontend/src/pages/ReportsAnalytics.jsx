import React, { useState, useEffect } from 'react';
import { reportAPI, departmentAPI, deviceAPI } from '../services/api';
import { StatusBadge } from '../components/Badge';
import { BarChart3, Download, Filter, Printer, FileText } from 'lucide-react';

export default function ReportsAnalytics() {
  const [reportData, setReportData] = useState([]);
  const [summary, setSummary] = useState(null);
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
      const [sumRes, deptRes, typeRes] = await Promise.all([
        reportAPI.getSummary(),
        departmentAPI.list(),
        deviceAPI.getTypes(),
      ]);
      if (sumRes.data.success) setSummary(sumRes.data.summary);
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

    const headers = ['Device ID', 'Serial Number', 'Brand', 'Model', 'Category', 'Department', 'Status', 'Condition', 'Estimated Value', 'Recommendation', 'Certificate Ref'];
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

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.map(x => `"${x}"`).join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ecoledger_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Institutional Lifecycle Analytics & Compliance Reporting
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Comprehensive disposition metrics, department asset distribution, and environmental audit exports.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => window.print()}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Printer size={16} />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      {summary && (
        <div className="grid-cols-4" style={{ marginBottom: '20px' }}>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>TOTAL ASSETS</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{summary.totalDevices}</div>
          </div>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>REPAIRED / REFURBISHED</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>{summary.repaired}</div>
          </div>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>DONATED TO OUTREACH</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#7C3AED' }}>{summary.donated}</div>
          </div>
          <div className="card" style={{ padding: '16px', marginBottom: 0 }}>
            <div style={{ fontSize: '0.74rem', color: '#64748B', fontWeight: 600 }}>RECYCLED & CERTIFIED</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F766E' }}>{summary.recycled}</div>
          </div>
        </div>
      )}

      {/* Filter Header */}
      <div className="card" style={{ padding: '16px', marginBottom: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '10px' }}>
          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>Department</label>
            <select value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All Categories</option>
              {types.map((t) => (
                <option key={t.type_id} value={t.type_id}>{t.category}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>Status</label>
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
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>

          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: '4px' }}>End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Filtered Results Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Filtered Equipment Audit Records ({reportData.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Brand & Model</th>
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
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>S/N: {d.serial_number}</div>
                  </td>
                  <td>{d.category}</td>
                  <td>{d.dept_name}</td>
                  <td><StatusBadge status={d.current_status} /></td>
                  <td>{d.condition_score}/10</td>
                  <td style={{ fontWeight: 600 }}>Rs. {parseFloat(d.estimated_value || 0).toLocaleString()}</td>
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
      </div>
    </div>
  );
}
