import React, { useState, useEffect } from 'react';
import { deviceAPI, departmentAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PlusCircle, QrCode, CheckCircle2, ArrowRight } from 'lucide-react';

export default function DeviceRegistration({ setActivePage, setSelectedDeviceId }) {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successResult, setSuccessResult] = useState(null);

  // Form Fields
  const [serialNumber, setSerialNumber] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [deptId, setDeptId] = useState('');
  const [typeId, setTypeId] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [conditionScore, setConditionScore] = useState(7);
  const [estimatedValue, setEstimatedValue] = useState(25000);
  const [hazardous, setHazardous] = useState(false);
  const [initialCondition, setInitialCondition] = useState('GOOD');
  const [location, setLocation] = useState('Intake Store Room');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchMetadata();
  }, []);

  const fetchMetadata = async () => {
    try {
      const [deptRes, typeRes] = await Promise.all([
        departmentAPI.list(),
        deviceAPI.getTypes(),
      ]);
      if (deptRes.data.success) {
        setDepartments(deptRes.data.departments);
        if (deptRes.data.departments.length > 0) setDeptId(deptRes.data.departments[0].dept_id);
      }
      if (typeRes.data.success) {
        setTypes(typeRes.data.deviceTypes);
        if (typeRes.data.deviceTypes.length > 0) setTypeId(typeRes.data.deviceTypes[0].type_id);
      }
    } catch (err) {
      console.error('Error fetching metadata:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await deviceAPI.register({
        serial_number: serialNumber,
        brand,
        model,
        dept_id: deptId,
        type_id: typeId,
        purchase_date: purchaseDate,
        condition_score: parseInt(conditionScore, 10),
        estimated_value: parseFloat(estimatedValue),
        hazardous,
        initial_condition: initialCondition,
        location,
        remarks,
      });

      if (res.data.success) {
        setSuccessResult(res.data);
        toast.success(`Registered ${res.data.deviceId} with QR tag`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (successResult) {
    return (
      <div className="card" style={{ maxWidth: '600px', margin: '40px auto', textAlign: 'center', padding: '36px' }}>
        <div style={{ width: '60px', height: '60px', background: '#D1FAE5', color: '#059669', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px' }}>
          <CheckCircle2 size={36} />
        </div>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', marginBottom: '8px' }}>
          Equipment Registered Successfully!
        </h2>
        <p style={{ color: '#64748B', fontSize: '0.9rem', marginBottom: '20px' }}>
          Asset has been assigned unique identifier <strong style={{ color: '#0F172A', fontFamily: 'var(--font-mono)' }}>{successResult.deviceId}</strong> and logged into institutional custody.
        </p>

        {successResult.qrCode && (
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px', display: 'inline-block', marginBottom: '24px' }}>
            <img src={successResult.qrCode} alt="Equipment QR" style={{ width: '160px', height: '160px', margin: '0 auto' }} />
            <div style={{ fontWeight: 800, fontFamily: 'var(--font-mono)', marginTop: '8px' }}>{successResult.deviceId}</div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
          <button
            onClick={() => {
              setSelectedDeviceId(successResult.deviceId);
              setActivePage('device-details');
            }}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <span>View Full Profile</span>
            <ArrowRight size={16} />
          </button>
          <button
            onClick={() => {
              setSuccessResult(null);
              setSerialNumber('');
              setBrand('');
              setModel('');
              setRemarks('');
            }}
            className="btn btn-secondary"
          >
            Register Another Device
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
          Register Electronic Equipment
        </h2>
        <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
          Enter physical hardware specifications, initial condition assessment, and department custody.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card">
        <h3 className="card-title" style={{ marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '10px' }}>
          1. Physical Hardware Attributes
        </h3>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Brand / Manufacturer *</label>
            <input
              type="text"
              placeholder="e.g. Dell, HP, Lenovo, Cisco, Apple"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Model Name / Number *</label>
            <input
              type="text"
              placeholder="e.g. Latitude 5420, ThinkStation P520"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Serial Number (Hardware Barcode) *</label>
            <input
              type="text"
              placeholder="Unique OEM Serial Number"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Device Category *</label>
            <select value={typeId} onChange={(e) => setTypeId(e.target.value)} required>
              {types.map((t) => (
                <option key={t.type_id} value={t.type_id}>
                  {t.category} ({t.typical_lifespan_years} yr life)
                </option>
              ))}
            </select>
          </div>
        </div>

        <h3 className="card-title" style={{ marginTop: '16px', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '10px' }}>
          2. Custody, Valuation & Environmental Safety
        </h3>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Department Ownership *</label>
            <select value={deptId} onChange={(e) => setDeptId(e.target.value)} required>
              {departments.map((d) => (
                <option key={d.dept_id} value={d.dept_id}>{d.dept_name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Purchase Date (approximate if unconfirmed)</label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
            />
          </div>
        </div>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Estimated Residual Asset Value (INR) *</label>
            <input
              type="number"
              min="0"
              step="500"
              value={estimatedValue}
              onChange={(e) => setEstimatedValue(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Physical Condition Score: {conditionScore} / 10</label>
            <input
              type="range"
              min="1"
              max="10"
              value={conditionScore}
              onChange={(e) => setConditionScore(e.target.value)}
              style={{ marginTop: '8px' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B' }}>
              <span>1 (Severe Damage)</span>
              <span>5 (Fair)</span>
              <span>10 (Pristine Like-New)</span>
            </div>
          </div>
        </div>

        <div className="form-group" style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: 0 }}>
            <input
              type="checkbox"
              checked={hazardous}
              onChange={(e) => setHazardous(e.target.checked)}
              style={{ width: 'auto' }}
            />
            <span style={{ fontWeight: 700, color: hazardous ? '#DC2626' : '#1E293B' }}>
              Contains Hazardous Materials (Swollen batteries, heavy lead/mercury, chemical leakage risk)
            </span>
          </label>
        </div>

        <h3 className="card-title" style={{ marginTop: '16px', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '10px' }}>
          3. Collection & Intake Event
        </h3>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Physical Storage / Intake Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. CS Lab 4, Central Store Room"
            />
          </div>

          <div className="form-group">
            <label>Initial Intake Condition</label>
            <select value={initialCondition} onChange={(e) => setInitialCondition(e.target.value)}>
              <option value="EXCELLENT">EXCELLENT (Fully functional, no defects)</option>
              <option value="GOOD">GOOD (Minor cosmetic wear)</option>
              <option value="FAIR">FAIR (Operational with degraded component)</option>
              <option value="POOR">POOR (Non-functional, overhaul needed)</option>
              <option value="CRITICAL">CRITICAL (Physical damage / hazard risk)</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Technical Intake Observations / Accessories Received</label>
          <textarea
            rows="3"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Received with original power adapter. Screws missing on bottom base cover."
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
          <button
            type="button"
            onClick={() => setActivePage('devices')}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <PlusCircle size={16} />
            <span>{loading ? 'Registering & Generating QR...' : 'Register Equipment'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
