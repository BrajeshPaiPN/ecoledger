import React, { useState, useEffect } from 'react';
import { deviceAPI, certificateAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { StatusBadge, RecommendationBadge } from '../components/Badge';
import { TableSkeleton } from '../components/Skeleton';
import {
  ArrowLeft,
  ShieldCheck,
  FileText,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
} from 'lucide-react';

const LIFECYCLE_STEPS = [
  { key: 'REGISTERED', label: 'Registered' },
  { key: 'COLLECTED', label: 'Collected' },
  { key: 'INSPECTED', label: 'Inspected' },
  { key: 'ACTIVE', label: 'Repair / Stage' },
  { key: 'TERMINAL', label: 'Final Outcome' },
];

function getStepIndex(status) {
  switch (status) {
    case 'REGISTERED': return 0;
    case 'COLLECTED': return 1;
    case 'INSPECTED': return 2;
    case 'UNDER_REPAIR':
    case 'REPAIRED':
    case 'READY_FOR_DISPOSAL': return 3;
    case 'DONATED':
    case 'RECYCLED':
    case 'SPECIAL_DISPOSAL': return 4;
    default: return 0;
  }
}

export default function DeviceDetails({ deviceId, setActivePage, setSelectedDeviceId }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (deviceId) {
      fetchDetails();
    } else {
      setData(null);
      setError('');
      setLoading(false);
    }
  }, [deviceId]);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await deviceAPI.getById(deviceId);
      if (res.data?.success) {
        setData(res.data);
      } else {
        setError(res.data?.error || 'Unable to load device profile.');
      }
    } catch (err) {
      const message = err.response?.data?.error || err.message || 'Failed to load device profile.';
      setError(message);
      toast.error('Failed to load device profile');
    } finally {
      setLoading(false);
    }
  };

  const copyText = (label, value) => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    toast.success(`${label} copied to clipboard`);
  };

  if (!deviceId) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '48px 24px', maxWidth: '520px', margin: '48px auto' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: '#F1F5F9',
            color: '#475569',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <FileText size={24} />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
          No device selected
        </h3>
        <p style={{ fontSize: '0.86rem', color: '#64748B', marginBottom: '20px' }}>
          Select a device from the Registry to inspect its full lifecycle profile.
        </p>
        <button type="button" onClick={() => setActivePage('devices')} className="btn btn-primary btn-sm">
          <ArrowLeft size={14} />
          <span>Back to Registry</span>
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="card">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '48px 24px', maxWidth: '520px', margin: '48px auto' }}>
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            background: '#FEF2F2',
            color: '#DC2626',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <AlertTriangle size={24} />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
          Unable to load device profile
        </h3>
        <p style={{ fontSize: '0.86rem', color: '#64748B', marginBottom: '20px' }}>
          {error || 'Device details could not be retrieved from the server.'}
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
          <button type="button" onClick={fetchDetails} className="btn btn-primary btn-sm">
            Retry
          </button>
          <button type="button" onClick={() => setActivePage('devices')} className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} />
            <span>Back to Registry</span>
          </button>
        </div>
      </div>
    );
  }

  const {
    device,
    collection,
    inspections,
    recommendation,
    repairs,
    transfers,
    donation,
    disposal,
    lifecycleEvents,
    mongoInspection,
  } = data;

  const currentStep = getStepIndex(device.current_status);
  const explorerBase = disposal?.block_number && disposal.block_number > 100000 ? 'https://amoy.polygonscan.com' : null;
  const explorerTxUrl = explorerBase && disposal?.on_chain_tx_hash ? `${explorerBase}/tx/${disposal.on_chain_tx_hash}` : null;

  return (
    <div>
      {/* Top Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
        <button onClick={() => setActivePage('devices')} className="btn btn-secondary btn-sm">
          <ArrowLeft size={14} />
          <span>Back to Registry</span>
        </button>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {(device.current_status === 'REGISTERED' || device.current_status === 'COLLECTED') && (
            <button
              onClick={() => {
                setSelectedDeviceId(device.device_id);
                setActivePage('inspection');
              }}
              className="btn btn-primary btn-sm"
            >
              Perform Inspection
            </button>
          )}
          {(device.current_status === 'INSPECTED' || device.current_status === 'UNDER_REPAIR') && (
            <button
              onClick={() => {
                setSelectedDeviceId(device.device_id);
                setActivePage('repairs');
              }}
              className="btn btn-secondary btn-sm"
            >
              Manage Repair
            </button>
          )}
          {device.current_status === 'READY_FOR_DISPOSAL' && (
            <button
              onClick={() => {
                setSelectedDeviceId(device.device_id);
                setActivePage('disposals');
              }}
              className="btn btn-primary btn-sm"
            >
              Anchor Certified Disposal
            </button>
          )}
        </div>
      </div>

      {/* Main Header Card */}
      <div className="card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '18px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
              <span className="code-hash" style={{ fontWeight: 700, fontSize: '0.82rem' }}>{device.device_id}</span>
              <StatusBadge status={device.current_status} />
              {device.hazardous ? (
                <span className="badge badge-special-disposal">
                  <AlertTriangle size={11} />
                  <span>HAZARDOUS MATERIAL</span>
                </span>
              ) : null}
            </div>

            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--navy-900)', letterSpacing: '-0.025em' }}>
              {device.brand} {device.model}
            </h1>
            <div style={{ fontSize: '0.84rem', color: '#64748B', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span>
                S/N: <strong style={{ fontFamily: 'var(--font-mono)', color: '#334155' }}>{device.serial_number}</strong>
              </span>
              <button type="button" className="btn-icon" onClick={() => copyText('Serial number', device.serial_number)} title="Copy serial">
                <Copy size={12} />
              </button>
              <span>•</span>
              <span><strong>{device.category}</strong></span>
              <span>•</span>
              <span>{device.dept_name} ({device.building})</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '18px', background: '#F8FAFC', padding: '14px 20px', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700, letterSpacing: '0.06em' }}>CONDITION</div>
              <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>{device.condition_score}/10</div>
            </div>
            <div style={{ width: '1px', background: 'var(--border)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700, letterSpacing: '0.06em' }}>EST. VALUE</div>
              <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#059669' }}>
                ₹{parseFloat(device.estimated_value || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <div style={{ width: '1px', background: 'var(--border)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700, letterSpacing: '0.06em' }}>LIFESPAN</div>
              <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>{device.typical_lifespan_years} yrs</div>
            </div>
          </div>
        </div>
      </div>

      {/* Visual Lifecycle Stepper */}
      <div className="stepper">
        {LIFECYCLE_STEPS.map((step, idx) => {
          const isDone = idx < currentStep;
          const isCurrent = idx === currentStep;
          return (
            <React.Fragment key={step.key}>
              <div className={`stepper-item ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                <div className="stepper-circle">
                  {isDone ? <Check size={14} /> : idx + 1}
                </div>
                <div style={{ fontSize: '0.78rem', fontWeight: isCurrent || isDone ? 700 : 500, color: isCurrent || isDone ? '#0F172A' : '#64748B', whiteSpace: 'nowrap' }}>
                  {step.label}
                </div>
              </div>
              {idx < LIFECYCLE_STEPS.length - 1 && (
                <div className={`stepper-line ${idx < currentStep ? 'done' : ''}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Segmented Tabs */}
      <div className="tab-bar">
        {[
          { id: 'overview', label: 'Overview & QR Tag' },
          { id: 'inspection', label: `Inspections (${inspections.length})` },
          { id: 'recommendation', label: 'Recommendation' },
          { id: 'repairs', label: `Repairs (${repairs.length})` },
          { id: 'transfers', label: `Transfers (${transfers.length})` },
          { id: 'outcome', label: 'Outcome & Blockchain' },
          { id: 'timeline', label: `Audit Trail (${lifecycleEvents.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid-cols-2">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '14px' }}>Device Specifications (MySQL BCNF Store)</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
              <div><strong style={{ color: '#64748B' }}>Device ID:</strong> <span className="code-hash">{device.device_id}</span></div>
              <div><strong style={{ color: '#64748B' }}>Serial Number:</strong> <span className="code-hash">{device.serial_number}</span></div>
              <div><strong style={{ color: '#64748B' }}>Brand &amp; Model:</strong> {device.brand} {device.model}</div>
              <div><strong style={{ color: '#64748B' }}>Category &amp; Class:</strong> {device.category} ({device.hazard_class})</div>
              <div><strong style={{ color: '#64748B' }}>Department:</strong> {device.dept_name} (Contact: {device.contact_person}, {device.contact_email})</div>
              <div><strong style={{ color: '#64748B' }}>Purchase Date:</strong> {device.purchase_date || 'N/A'}</div>
              <div><strong style={{ color: '#64748B' }}>Current Status:</strong> <StatusBadge status={device.current_status} /></div>
              <div><strong style={{ color: '#64748B' }}>Registered At:</strong> {new Date(device.created_at).toLocaleString()}</div>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '14px' }}>Intake, Collection &amp; QR Asset Tag</h3>
            <div style={{ display: 'flex', gap: '18px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                {collection ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
                    <div><strong style={{ color: '#64748B' }}>Collection ID:</strong> <span className="code-hash">{collection.collection_id}</span></div>
                    <div><strong style={{ color: '#64748B' }}>Collection Date:</strong> {collection.collection_date}</div>
                    <div><strong style={{ color: '#64748B' }}>Collected By:</strong> {collection.collected_by}</div>
                    <div><strong style={{ color: '#64748B' }}>Source Location:</strong> {collection.location}</div>
                    <div><strong style={{ color: '#64748B' }}>Initial Condition:</strong> <strong>{collection.initial_condition}</strong></div>
                    <div><strong style={{ color: '#64748B' }}>Intake Notes:</strong> {collection.remarks || 'None'}</div>
                  </div>
                ) : (
                  <p style={{ color: '#64748B', fontSize: '0.86rem' }}>Awaiting collection pickup into central custody.</p>
                )}
              </div>

              {device.qr_code && (
                <div style={{ textAlign: 'center', background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '12px', padding: '14px' }}>
                  <img src={device.qr_code} alt={`QR ${device.device_id}`} style={{ width: '122px', height: '122px', display: 'block', margin: '0 auto', borderRadius: '6px' }} />
                  <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#0F172A', marginTop: '8px' }}>
                    {device.device_id}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INSPECTION */}
      {activeTab === 'inspection' && (
        <div>
          {inspections.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '44px', color: '#64748B' }}>
              No technical inspections recorded yet for this device.
            </div>
          ) : (
            inspections.map((insp) => (
              <div key={insp.inspection_id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span className="code-hash" style={{ fontWeight: 700 }}>{insp.inspection_id}</span>
                    <span style={{ color: '#64748B', fontSize: '0.82rem', marginLeft: '10px' }}>
                      Inspected {insp.inspection_date} by <strong>{insp.technician_name || 'Staff Technician'}</strong>
                    </span>
                  </div>
                  <span className="badge badge-repaired">
                    Repair Ratio: {(parseFloat(insp.repair_cost_ratio || 0) * 100).toFixed(1)}%
                  </span>
                </div>

                <div className="grid-cols-3" style={{ marginBottom: '14px' }}>
                  <div style={{ background: '#F8FAFC', border: '1px solid var(--border-subtle)', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>OVERALL CONDITION</div>
                    <div style={{ fontWeight: 800, marginTop: '2px' }}>{insp.overall_condition}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid var(--border-subtle)', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>BATTERY HEALTH</div>
                    <div className="tabular-nums" style={{ fontWeight: 800, marginTop: '2px' }}>
                      {insp.battery_health_pct !== null ? `${insp.battery_health_pct}%` : 'N/A'}
                    </div>
                  </div>
                  <div style={{ background: '#F8FAFC', border: '1px solid var(--border-subtle)', padding: '12px', borderRadius: '10px' }}>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 700 }}>EST. REPAIR COST</div>
                    <div className="tabular-nums" style={{ fontWeight: 800, marginTop: '2px' }}>
                      ₹{parseFloat(insp.estimated_repair_cost || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '0.86rem', marginBottom: '12px', color: '#334155' }}>
                  <strong>Technician Remarks:</strong> {insp.remarks}
                </div>

                {mongoInspection && (
                  <div style={{ marginTop: '14px', background: '#FAF5FF', border: '1px solid #E9D5FF', borderRadius: '12px', padding: '16px' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#6D28D9', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                      MongoDB Flexible Inspection Document (Linked via device_id)
                    </div>

                    {mongoInspection.hardwareSpecs && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', fontSize: '0.8rem', marginBottom: '12px' }}>
                        <div><strong>CPU:</strong> {mongoInspection.hardwareSpecs.cpu}</div>
                        <div><strong>RAM:</strong> {mongoInspection.hardwareSpecs.ram}</div>
                        <div><strong>Storage:</strong> {mongoInspection.hardwareSpecs.storage}</div>
                        <div><strong>Battery:</strong> {mongoInspection.hardwareSpecs.batterySpecs}</div>
                        <div><strong>Screen:</strong> {mongoInspection.hardwareSpecs.screenCondition}</div>
                        <div><strong>Ports:</strong> {mongoInspection.hardwareSpecs.portIntegrity}</div>
                      </div>
                    )}

                    {mongoInspection.hazardousMaterials && (
                      <div style={{ fontSize: '0.8rem', borderTop: '1px solid #E9D5FF', paddingTop: '10px', marginBottom: '12px' }}>
                        <strong>Hazardous Telemetry:</strong> Lithium: {mongoInspection.hazardousMaterials.containsLithium ? 'Yes' : 'No'} |{' '}
                        Lead/Heavy Metals: {mongoInspection.hazardousMaterials.containsLead || mongoInspection.hazardousMaterials.radiationOrHeavyMetals ? 'Yes' : 'No'} |{' '}
                        Swollen: <strong style={{ color: mongoInspection.hazardousMaterials.batterySwollen ? '#DC2626' : 'inherit' }}>{mongoInspection.hazardousMaterials.batterySwollen ? 'YES (DANGER)' : 'No'}</strong> |{' '}
                        Leakage: <strong style={{ color: mongoInspection.hazardousMaterials.leakageDetected ? '#DC2626' : 'inherit' }}>{mongoInspection.hazardousMaterials.leakageDetected ? 'YES (DANGER)' : 'No'}</strong>
                      </div>
                    )}

                    {Array.isArray(mongoInspection.componentChecklist) && mongoInspection.componentChecklist.length > 0 && (
                      <div style={{ borderTop: '1px solid #E9D5FF', paddingTop: '10px', marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#5B21B6', marginBottom: '8px' }}>Component Checklist</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
                          {mongoInspection.componentChecklist.map((item, idx) => (
                            <div key={idx} style={{ background: '#FFFFFF', border: '1px solid #E9D5FF', borderRadius: '8px', padding: '9px 11px', fontSize: '0.78rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                                <strong>{item.component}</strong>
                                <span
                                  className="badge"
                                  style={{
                                    padding: '2px 7px',
                                    fontSize: '0.66rem',
                                    background: item.status === 'OPERATIONAL' ? '#ECFDF5' : item.status === 'DEGRADED' ? '#FFFBEB' : '#FEF2F2',
                                    color: item.status === 'OPERATIONAL' ? '#047857' : item.status === 'DEGRADED' ? '#B45309' : '#B91C1C',
                                    borderColor: item.status === 'OPERATIONAL' ? '#A7F3D0' : item.status === 'DEGRADED' ? '#FDE68A' : '#FECACA',
                                  }}
                                >
                                  {item.status}
                                </span>
                              </div>
                              <div style={{ color: '#64748B', fontSize: '0.73rem' }}>{item.notes}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {mongoInspection.diagnostics && (
                      <div style={{ borderTop: '1px solid #E9D5FF', paddingTop: '10px', fontSize: '0.8rem', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                        <span><strong>Battery Wear:</strong> {mongoInspection.diagnostics.batteryWearPct ?? 0}%</span>
                        <span><strong>Thermal Throttling:</strong> {mongoInspection.diagnostics.thermalThrottling ? 'Yes' : 'No'}</span>
                        <span><strong>Power Draw:</strong> {mongoInspection.diagnostics.powerDrawWatts ?? 'N/A'}W</span>
                        {Array.isArray(mongoInspection.diagnostics.errorCodes) && mongoInspection.diagnostics.errorCodes.length > 0 && (
                          <span><strong>Codes:</strong> <span className="code-hash">{mongoInspection.diagnostics.errorCodes.join(', ')}</span></span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: RECOMMENDATION */}
      {activeTab === 'recommendation' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Smart Disposal Recommendation Decision</h3>
            {recommendation && <RecommendationBadge type={recommendation.recommendation_type} />}
          </div>

          {recommendation ? (
            <div>
              <div style={{ background: '#F0FDF4', borderLeft: '4px solid #059669', padding: '18px', borderRadius: '0 12px 12px 0', marginBottom: '16px' }}>
                <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 800, letterSpacing: '0.06em' }}>SYSTEM RATIONALE</div>
                <p style={{ fontSize: '0.94rem', fontWeight: 600, color: '#0F172A', marginTop: '6px', lineHeight: 1.55 }}>
                  {recommendation.reasoning}
                </p>
                <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '10px' }}>
                  Confidence: <strong>{recommendation.confidence_score}%</strong> • Repair-Cost/Value Ratio:{' '}
                  <strong>{(parseFloat(recommendation.repair_cost_ratio || 0) * 100).toFixed(1)}%</strong> • Evaluated:{' '}
                  {new Date(recommendation.generated_at).toLocaleString()}
                </div>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#64748B' }}>
                Safety overrides (swollen batteries, toxic metals, electrolyte leaks) always take priority over economic reuse metrics.
              </p>
            </div>
          ) : (
            <p style={{ color: '#64748B', fontSize: '0.86rem' }}>
              No recommendation generated yet. Perform a technical inspection to trigger the rule engine.
            </p>
          )}
        </div>
      )}

      {/* TAB 4: REPAIRS */}
      {activeTab === 'repairs' && (
        <div>
          {repairs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '44px', color: '#64748B' }}>
              No repair jobs recorded for this device.
            </div>
          ) : (
            repairs.map((rep) => (
              <div key={rep.repair_id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div>
                    <span className="code-hash" style={{ fontWeight: 700 }}>{rep.repair_id}</span>
                    <span style={{ marginLeft: '10px', fontSize: '0.82rem', color: '#64748B' }}>Assigned to {rep.technician_name}</span>
                  </div>
                  <span className={`badge ${rep.status === 'COMPLETED' ? 'badge-repaired' : 'badge-under-repair'}`}>
                    <span className="badge-dot" />
                    {rep.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.86rem', marginBottom: '6px' }}><strong>Problem:</strong> {rep.problem_description}</div>
                <div style={{ fontSize: '0.86rem', marginBottom: '6px' }}><strong>Parts Replaced:</strong> {rep.parts_replaced || 'Pending'}</div>
                <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                  Cost: <strong className="tabular-nums">₹{parseFloat(rep.repair_cost || 0).toLocaleString('en-IN')}</strong> • Started: {rep.start_date} • Completed: {rep.completion_date || 'In Progress'}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 5: TRANSFERS */}
      {activeTab === 'transfers' && (
        <div className="card" style={{ padding: transfers.length ? 0 : '44px', overflow: 'hidden' }}>
          {transfers.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#64748B' }}>No custody transfers logged for this device.</p>
          ) : (
            <div className="table-responsive">
              <table>
                <thead>
                  <tr>
                    <th>Transfer ID</th>
                    <th>From Location</th>
                    <th>To Location</th>
                    <th>Handled By</th>
                    <th>Date</th>
                    <th>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((trf) => (
                    <tr key={trf.transfer_id}>
                      <td><span className="code-hash" style={{ fontWeight: 700 }}>{trf.transfer_id}</span></td>
                      <td>{trf.from_location}</td>
                      <td>{trf.to_location}</td>
                      <td>{trf.handled_by}</td>
                      <td>{trf.transfer_date}</td>
                      <td>{trf.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: OUTCOME & BLOCKCHAIN */}
      {activeTab === 'outcome' && (
        <div>
          {disposal ? (
            <div className="card" style={{ border: '1px solid #A7F3D0' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#047857' }}>
                  <ShieldCheck size={22} />
                  <h3 style={{ fontSize: '1.12rem', fontWeight: 800 }}>Certified Disposal &amp; On-Chain Proof</h3>
                </div>
                <span className={`badge ${disposal.verification_status === 'REVOKED' ? 'badge-special-disposal' : 'badge-repaired'}`}>
                  <span className="badge-dot" />
                  {disposal.verification_status || 'ANCHORED'}
                </span>
              </div>

              <div style={{ background: '#F0FDF4', border: '1px solid #A7F3D0', borderRadius: '12px', padding: '18px', marginBottom: '18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', fontSize: '0.85rem' }}>
                  <div><strong>Recycler Facility:</strong> {disposal.recycler_name}</div>
                  <div><strong>License Number:</strong> {disposal.license_number}</div>
                  <div><strong>Method:</strong> {disposal.method}</div>
                  <div><strong>Execution Date:</strong> {disposal.disposal_date}</div>
                  <div><strong>Certificate Ref:</strong> <span className="code-hash" style={{ fontWeight: 700 }}>{disposal.certificate_number}</span></div>
                  <div><strong>Block / Contract:</strong> <span className="code-hash">#{disposal.block_number ?? '—'}</span></div>
                </div>

                <div style={{ marginTop: '14px', borderTop: '1px solid #A7F3D0', paddingTop: '12px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 800, textTransform: 'uppercase', marginBottom: '4px' }}>
                    Certificate SHA-256 Hash
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className="code-hash" style={{ background: '#FFFFFF', flex: 1 }}>{disposal.certificate_hash}</div>
                    <button type="button" className="btn-icon" onClick={() => copyText('Certificate hash', disposal.certificate_hash)} title="Copy hash">
                      <Copy size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: 800, textTransform: 'uppercase', marginBottom: '4px' }}>
                    On-Chain Transaction Hash
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className="code-hash" style={{ background: '#FFFFFF', flex: 1 }}>{disposal.on_chain_tx_hash}</div>
                    <button type="button" className="btn-icon" onClick={() => copyText('Transaction hash', disposal.on_chain_tx_hash)} title="Copy tx hash">
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <a
                  href={certificateAPI.downloadPdfUrl(disposal.certificate_number || disposal.certificate_id)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  <FileText size={16} />
                  <span>Download Verified PDF Certificate</span>
                </a>
                {explorerTxUrl && (
                  <a href={explorerTxUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
                    <span>View Transaction on PolygonScan</span>
                    <ExternalLink size={15} />
                  </a>
                )}
              </div>
            </div>
          ) : donation ? (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '14px' }}>Community Outreach Donation Handover</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
                <div><strong>Recipient Organization:</strong> {donation.recipient_organization}</div>
                <div><strong>Contact Details:</strong> {donation.contact_info}</div>
                <div><strong>Handed Over By:</strong> {donation.handover_by}</div>
                <div><strong>Donation Date:</strong> {donation.donation_date}</div>
                <div><strong>Condition at Donation:</strong> {donation.condition_at_donation}</div>
                <div><strong>Remarks:</strong> {donation.remarks}</div>
              </div>
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '44px', color: '#64748B' }}>
              Device has not yet reached a terminal outcome (Donation, Recycling, or Special Disposal).
            </div>
          )}
        </div>
      )}

      {/* TAB 7: TIMELINE */}
      {activeTab === 'timeline' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '20px' }}>
            Chronological Lifecycle Events (Immutable Audit Log)
          </h3>

          <div style={{ position: 'relative', paddingLeft: '28px' }}>
            <div style={{ position: 'absolute', left: '8px', top: '8px', bottom: '8px', width: '2px', background: '#E2E8F0' }} />

            {lifecycleEvents.map((evt) => (
              <div key={evt.event_id} style={{ position: 'relative', marginBottom: '22px' }}>
                <div style={{ position: 'absolute', left: '-25px', top: '5px', width: '12px', height: '12px', borderRadius: '50%', background: '#059669', border: '2px solid #FFFFFF', boxShadow: '0 0 0 3px #D1FAE5' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>{evt.event_type.replace(/_/g, ' ')}</span>
                  <span style={{ fontSize: '0.74rem', color: '#64748B' }}>{new Date(evt.timestamp).toLocaleString()}</span>
                  <span className="code-hash" style={{ fontSize: '0.69rem' }}>
                    {evt.from_status} → {evt.to_status}
                  </span>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#334155', marginTop: '4px' }}>{evt.details}</p>
                <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '3px' }}>
                  By: <strong>{evt.performed_by}</strong>
                  {evt.metadata_hash && (
                    <> • SHA-256: <span className="code-hash">{evt.metadata_hash.substring(0, 16)}…</span></>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
