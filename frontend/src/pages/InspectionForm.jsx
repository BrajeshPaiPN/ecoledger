import React, { useState, useEffect } from 'react';
import { deviceAPI, inspectionAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { RecommendationBadge } from '../components/Badge';
import Modal from '../components/Modal';
import { ClipboardCheck, Sparkles, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

export default function InspectionForm({ deviceId, setActivePage, setSelectedDeviceId }) {
  const toast = useToast();
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(deviceId || '');
  const [deviceDetails, setDeviceDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recommendationResult, setRecommendationResult] = useState(null);

  // Inspection form states
  const [overallCondition, setOverallCondition] = useState('GOOD');
  const [physicalCondition, setPhysicalCondition] = useState('Minor surface scuffs, hinges intact');
  const [functionalCondition, setFunctionalCondition] = useState('Powers on normally, benchmark functional');
  const [batteryHealthPct, setBatteryHealthPct] = useState(85);
  const [repairCost, setRepairCost] = useState(0);
  const [currentValue, setCurrentValue] = useState(20000);
  const [remarks, setRemarks] = useState('');

  // MongoDB flexible fields
  const [cpu, setCpu] = useState('Intel Core i5 / AMD Ryzen');
  const [ram, setRam] = useState('16 GB');
  const [storage, setStorage] = useState('512 GB SSD');
  const [batterySwollen, setBatterySwollen] = useState(false);
  const [leakageDetected, setLeakageDetected] = useState(false);

  useEffect(() => {
    fetchEligibleDevices();
  }, []);

  useEffect(() => {
    if (selectedDevice) {
      loadSelectedDeviceDetails(selectedDevice);
    }
  }, [selectedDevice]);

  const fetchEligibleDevices = async () => {
    try {
      const res = await deviceAPI.list({});
      if (res.data.success) {
        // Filter devices eligible for inspection
        const eligible = res.data.devices.filter(
          (d) => d.current_status === 'REGISTERED' || d.current_status === 'COLLECTED' || d.current_status === 'INSPECTED'
        );
        setDevices(eligible);
        if (!selectedDevice && eligible.length > 0) {
          setSelectedDevice(eligible[0].device_id);
        }
      }
    } catch (err) {
      console.error('Error fetching eligible devices:', err);
    }
  };

  const loadSelectedDeviceDetails = async (id) => {
    try {
      setLoading(true);
      const res = await deviceAPI.getById(id);
      if (res.data.success) {
        const d = res.data.device;
        setDeviceDetails(d);
        setCurrentValue(parseFloat(d.estimated_value || 20000));
      }
    } catch (err) {
      console.error('Error loading device details:', err);
    } finally {
      setLoading(false);
    }
  };

  const repairRatio = currentValue > 0 ? (repairCost / currentValue) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDevice) return;

    setSubmitting(true);
    try {
      const res = await inspectionAPI.submit({
        device_id: selectedDevice,
        overall_condition: overallCondition,
        physical_condition: physicalCondition,
        functional_condition: functionalCondition,
        battery_health_pct: parseInt(batteryHealthPct, 10),
        estimated_repair_cost: parseFloat(repairCost),
        estimated_current_value: parseFloat(currentValue),
        remarks,
        hardware_specs: { cpu, ram, storage },
        hazardous_materials: {
          containsLithium: true,
          batterySwollen,
          leakageDetected,
        },
        diagnostics: {
          batteryWearPct: 100 - parseInt(batteryHealthPct, 10),
        },
      });

      if (res.data.success) {
        setRecommendationResult(res.data.recommendation);
        toast.success(`Inspection saved — Recommended: ${res.data.recommendation.recommendationType}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Inspection submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto' }}>
      <div style={{ marginBottom: '22px' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
          Technical Hardware Inspection
        </h2>
        <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
          Evaluate physical/functional status, identify hazardous indicators, and trigger the explainable recommendation engine.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card">
        {/* Device Selector */}
        <div className="form-group" style={{ marginBottom: '20px' }}>
          <label>Select Registered Asset for Inspection *</label>
          <select
            value={selectedDevice}
            onChange={(e) => setSelectedDevice(e.target.value)}
            style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}
            required
          >
            <option value="">-- Choose Equipment --</option>
            {devices.map((d) => (
              <option key={d.device_id} value={d.device_id}>
                {d.device_id} — {d.brand} {d.model} ({d.dept_name}) [{d.current_status}]
              </option>
            ))}
          </select>
        </div>

        {deviceDetails && (
          <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', border: '1px solid #E2E8F0', marginBottom: '22px', display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <div>
              <strong>Make/Model:</strong> {deviceDetails.brand} {deviceDetails.model} (S/N: {deviceDetails.serial_number})
            </div>
            <div>
              <strong>Category:</strong> {deviceDetails.category} (Typical Life: {deviceDetails.typical_lifespan_years} yrs)
            </div>
          </div>
        )}

        {/* Section 1: Physical & Functional */}
        <h3 className="card-title" style={{ marginBottom: '14px', borderBottom: '1px solid #E2E8F0', paddingBottom: '8px' }}>
          1. Condition Assessment
        </h3>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Overall Condition Grade *</label>
            <select value={overallCondition} onChange={(e) => setOverallCondition(e.target.value)} required>
              <option value="EXCELLENT">EXCELLENT (Flawless, complete)</option>
              <option value="GOOD">GOOD (Normal wear, fully functional)</option>
              <option value="FAIR">FAIR (Operational, partial defect)</option>
              <option value="POOR">POOR (Heavy faults, major repair needed)</option>
              <option value="HAZARDOUS">HAZARDOUS (Breached / dangerous)</option>
            </select>
          </div>

          <div className="form-group">
            <label>Battery Health State: {batteryHealthPct}%</label>
            <input
              type="range"
              min="0"
              max="100"
              value={batteryHealthPct}
              onChange={(e) => setBatteryHealthPct(e.target.value)}
              style={{ marginTop: '8px' }}
            />
          </div>
        </div>

        <div className="grid-cols-2">
          <div className="form-group">
            <label>Physical Integrity Observations</label>
            <input
              type="text"
              value={physicalCondition}
              onChange={(e) => setPhysicalCondition(e.target.value)}
              placeholder="e.g. Scuffs on chassis, screen scratch-free"
            />
          </div>

          <div className="form-group">
            <label>Functional / Benchmark Observations</label>
            <input
              type="text"
              value={functionalCondition}
              onChange={(e) => setFunctionalCondition(e.target.value)}
              placeholder="e.g. USB ports functional, GPU fan loud"
            />
          </div>
        </div>

        {/* Section 2: Financial Metrics & Repair Ratio */}
        <h3 className="card-title" style={{ marginTop: '16px', marginBottom: '14px', borderBottom: '1px solid #E2E8F0', paddingBottom: '8px' }}>
          2. Financial Metrics & Economic Viability
        </h3>

        <div className="grid-cols-3">
          <div className="form-group">
            <label>Current Estimated Value (INR) *</label>
            <input
              type="number"
              min="100"
              value={currentValue}
              onChange={(e) => setCurrentValue(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Estimated Repair Cost (INR)</label>
            <input
              type="number"
              min="0"
              value={repairCost}
              onChange={(e) => setRepairCost(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>Repair-Cost / Value Ratio</label>
            <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '8px', border: '1px solid #E2E8F0', fontWeight: 800, fontSize: '1.1rem', color: repairRatio > 0.6 ? '#DC2626' : repairRatio > 0.4 ? '#D97706' : '#059669' }}>
              {(repairRatio * 100).toFixed(1)}%
              <span style={{ fontSize: '0.74rem', fontWeight: 500, color: '#64748B', display: 'block' }}>
                {repairRatio <= 0.4 ? 'Economically Viable (< 40%)' : repairRatio <= 0.6 ? 'Refurbishment Range (40-60%)' : 'Exceeds Viability (> 60%)'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Safety & MongoDB Flexible Attributes */}
        <h3 className="card-title" style={{ marginTop: '16px', marginBottom: '14px', borderBottom: '1px solid #E2E8F0', paddingBottom: '8px' }}>
          3. Environmental Hazard Overrides & Diagnostic Schema (MongoDB)
        </h3>

        <div style={{ background: '#FFF1F2', border: '1px solid #FECDD3', padding: '14px', borderRadius: '8px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '20px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: '#9F1239' }}>
              <input
                type="checkbox"
                checked={batterySwollen}
                onChange={(e) => setBatterySwollen(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <span>Battery Swelling Detected (Safety Override)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', fontWeight: 700, color: '#9F1239' }}>
              <input
                type="checkbox"
                checked={leakageDetected}
                onChange={(e) => setLeakageDetected(e.target.checked)}
                style={{ width: 'auto' }}
              />
              <span>Chemical / Electrolyte Leakage Detected</span>
            </label>
          </div>
        </div>

        <div className="grid-cols-3">
          <div className="form-group">
            <label>CPU / Processor</label>
            <input type="text" value={cpu} onChange={(e) => setCpu(e.target.value)} />
          </div>
          <div className="form-group">
            <label>RAM Configuration</label>
            <input type="text" value={ram} onChange={(e) => setRam(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Storage Health</label>
            <input type="text" value={storage} onChange={(e) => setStorage(e.target.value)} />
          </div>
        </div>

        <div className="form-group">
          <label>Detailed Diagnostic Observations</label>
          <textarea
            rows="3"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Record hardware anomalies, parts requiring attention, or special precautions..."
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <Sparkles size={16} />
            <span>{submitting ? 'Evaluating Rules...' : 'Submit Inspection & Generate Recommendation'}</span>
          </button>
        </div>
      </form>

      {/* Recommendation Modal Result */}
      <Modal
        isOpen={Boolean(recommendationResult)}
        onClose={() => setRecommendationResult(null)}
        title="Smart Disposal Recommendation Engine"
        maxWidth="620px"
      >
        {recommendationResult && (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                Rule-Based System Recommendation
              </span>
              <div style={{ margin: '10px 0' }}>
                <RecommendationBadge type={recommendationResult.recommendationType} />
              </div>
              <div style={{ fontSize: '0.84rem', color: '#059669', fontWeight: 700 }}>
                Confidence Level: {recommendationResult.confidenceScore}%
              </div>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '16px', marginBottom: '18px' }}>
              <div style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>
                Explainable Decision Rationale
              </div>
              <p style={{ fontSize: '0.88rem', color: '#0F172A', lineHeight: 1.5 }}>
                {recommendationResult.reasoning}
              </p>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                Contributing Evaluation Factors
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(recommendationResult.factors || []).map((f, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '6px 10px', background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px' }}>
                    <span style={{ color: '#64748B' }}>{f.factor}</span>
                    <span style={{ fontWeight: 600 }}>{f.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => {
                  setRecommendationResult(null);
                  setSelectedDeviceId(selectedDevice);
                  setActivePage('device-details');
                }}
                className="btn btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <span>View Updated Device Profile</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
