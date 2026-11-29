import React, { useState, useEffect } from 'react';
import { deviceAPI, certificateAPI } from '../services/api';
import { StatusBadge, RecommendationBadge } from '../components/Badge';
import {
  ArrowLeft,
  Cpu,
  Clock,
  ShieldCheck,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  ArrowRightLeft,
  ExternalLink,
  QrCode,
  FileText,
} from 'lucide-react';

export default function DeviceDetails({ deviceId, setActivePage, setSelectedDeviceId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    if (deviceId) {
      fetchDetails();
    }
  }, [deviceId]);

  const fetchDetails = async () => {
    try {
      setLoading(true);
      const res = await deviceAPI.getById(deviceId);
      if (res.data.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Error fetching device details:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748B' }}>
        <p>Loading complete lifecycle profile for {deviceId}...</p>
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

  return (
    <div>
      {/* Back button and quick actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <button
          onClick={() => setActivePage('devices')}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={14} />
          <span>Back to Registry</span>
        </button>

        <div style={{ display: 'flex', gap: '10px' }}>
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

      {/* Main Profile Header Card */}
      <div className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{ fontSize: '0.82rem', fontFamily: 'var(--font-mono)', fontWeight: 700, background: '#E2E8F0', padding: '3px 8px', borderRadius: '6px' }}>
                {device.device_id}
              </span>
              <StatusBadge status={device.current_status} />
              {device.hazardous ? (
                <span style={{ background: '#FEE2E2', color: '#DC2626', padding: '3px 8px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 700 }}>
                  HAZARDOUS MATERIAL
                </span>
              ) : null}
            </div>

            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy-900)' }}>
              {device.brand} {device.model}
            </h1>
            <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
              Serial Number: <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: '#334155' }}>{device.serial_number}</span> •
              Category: <strong>{device.category}</strong> • Department: <strong>{device.dept_name} ({device.building})</strong>
            </p>
          </div>

          {/* Quick Metrics Badge */}
          <div style={{ display: 'flex', gap: '16px', background: '#F8FAFC', padding: '12px 18px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>CONDITION</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>{device.condition_score}/10</div>
            </div>
            <div style={{ width: '1px', background: '#E2E8F0' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>EST. VALUE</div>
              <div className="tabular-nums" style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>₹{parseFloat(device.estimated_value || 0).toLocaleString('en-IN')}</div>
            </div>
            <div style={{ width: '1px', background: '#E2E8F0' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>EXPECTED LIFE</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>{device.typical_lifespan_years} yrs</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #E2E8F0', marginBottom: '20px', gap: '4px' }}>
        {[
          { id: 'overview', label: 'Overview & Specs' },
          { id: 'inspection', label: `Inspection & Diagnostics (${inspections.length})` },
          { id: 'recommendation', label: 'Recommendation Engine' },
          { id: 'repairs', label: `Repairs (${repairs.length})` },
          { id: 'transfers', label: `Transfers (${transfers.length})` },
          { id: 'outcome', label: 'Final Outcome & Blockchain' },
          { id: 'timeline', label: `Event Audit Trail (${lifecycleEvents.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 18px',
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.88rem',
              color: activeTab === tab.id ? '#059669' : '#64748B',
              borderBottom: activeTab === tab.id ? '2px solid #059669' : '2px solid transparent',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid-cols-2">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '14px' }}>Device Details (MySQL BCNF Store)</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
              <div><strong style={{ color: '#64748B' }}>Device ID:</strong> <span style={{ fontFamily: 'var(--font-mono)' }}>{device.device_id}</span></div>
              <div><strong style={{ color: '#64748B' }}>Serial Number:</strong> <span style={{ fontFamily: 'var(--font-mono)' }}>{device.serial_number}</span></div>
              <div><strong style={{ color: '#64748B' }}>Brand & Model:</strong> {device.brand} {device.model}</div>
              <div><strong style={{ color: '#64748B' }}>Device Type:</strong> {device.category} ({device.hazard_class})</div>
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
                    <div><strong style={{ color: '#64748B' }}>Collection ID:</strong> <span style={{ fontFamily: 'var(--font-mono)' }}>{collection.collection_id}</span></div>
                    <div><strong style={{ color: '#64748B' }}>Collection Date:</strong> {collection.collection_date}</div>
                    <div><strong style={{ color: '#64748B' }}>Collected By:</strong> {collection.collected_by}</div>
                    <div><strong style={{ color: '#64748B' }}>Source Location:</strong> {collection.location}</div>
                    <div><strong style={{ color: '#64748B' }}>Initial Condition:</strong> <span style={{ fontWeight: 600 }}>{collection.initial_condition}</span></div>
                    <div><strong style={{ color: '#64748B' }}>Intake Notes:</strong> {collection.remarks || 'None'}</div>
                  </div>
                ) : (
                  <p style={{ color: '#64748B', fontSize: '0.86rem' }}>No separate collection record found (awaiting intake pickup).</p>
                )}
              </div>

              {device.qr_code && (
                <div style={{ textAlign: 'center', background: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: '10px', padding: '12px' }}>
                  <img src={device.qr_code} alt={`QR ${device.device_id}`} style={{ width: '115px', height: '115px', display: 'block', margin: '0 auto' }} />
                  <div style={{ fontSize: '0.7rem', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#0F172A', marginTop: '6px' }}>
                    {device.device_id}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INSPECTION & DIAGNOSTICS */}
      {activeTab === 'inspection' && (
        <div>
          {inspections.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
              <p>No technical inspections recorded yet for this device.</p>
            </div>
          ) : (
            inspections.map((insp) => (
              <div key={insp.inspection_id} className="card" style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.92rem' }}>{insp.inspection_id}</span>
                    <span style={{ color: '#64748B', fontSize: '0.82rem', marginLeft: '10px' }}>
                      Inspected on {insp.inspection_date} by {insp.technician_name || 'Staff Technician'}
                    </span>
                  </div>
                  <span style={{ fontWeight: 700, color: '#059669', fontSize: '0.85rem' }}>
                    Repair Ratio: {(parseFloat(insp.repair_cost_ratio || 0) * 100).toFixed(1)}%
                  </span>
                </div>

                <div className="grid-cols-3" style={{ marginBottom: '16px' }}>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>OVERALL CONDITION</div>
                    <div style={{ fontWeight: 700 }}>{insp.overall_condition}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>BATTERY HEALTH</div>
                    <div style={{ fontWeight: 700 }}>{insp.battery_health_pct !== null ? `${insp.battery_health_pct}%` : 'N/A'}</div>
                  </div>
                  <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>EST. REPAIR COST</div>
                    <div className="tabular-nums" style={{ fontWeight: 700 }}>₹{parseFloat(insp.estimated_repair_cost || 0).toLocaleString('en-IN')}</div>
                  </div>
                </div>

                <div style={{ fontSize: '0.86rem', marginBottom: '12px' }}>
                  <strong>Technician Remarks:</strong> {insp.remarks}
                </div>

                {/* MongoDB Flexible Document View */}
                {mongoInspection && (
                  <div style={{ marginTop: '16px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7042B8', textTransform: 'uppercase', marginBottom: '10px' }}>
                      MongoDB Flexible Inspection Document (Linked via device_id)
                    </div>
                    {mongoInspection.hardwareSpecs && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '0.8rem', marginBottom: '12px' }}>
                        <div><strong>CPU:</strong> {mongoInspection.hardwareSpecs.cpu}</div>
                        <div><strong>RAM:</strong> {mongoInspection.hardwareSpecs.ram}</div>
                        <div><strong>Storage:</strong> {mongoInspection.hardwareSpecs.storage}</div>
                        <div><strong>Battery:</strong> {mongoInspection.hardwareSpecs.batterySpecs}</div>
                        <div><strong>Screen:</strong> {mongoInspection.hardwareSpecs.screenCondition}</div>
                        <div><strong>Ports:</strong> {mongoInspection.hardwareSpecs.portIntegrity}</div>
                      </div>
                    )}

                    {mongoInspection.hazardousMaterials && (
                      <div style={{ fontSize: '0.8rem', borderTop: '1px solid #E2E8F0', paddingTop: '10px', marginBottom: '12px' }}>
                        <strong>Hazardous Telemetry:</strong> Lithium: {mongoInspection.hazardousMaterials.containsLithium ? 'Yes' : 'No'} |{' '}
                        Lead/Heavy Metals: {mongoInspection.hazardousMaterials.containsLead || mongoInspection.hazardousMaterials.radiationOrHeavyMetals ? 'Yes' : 'No'} |{' '}
                        Swollen: <strong style={{ color: mongoInspection.hazardousMaterials.batterySwollen ? '#DC2626' : 'inherit' }}>{mongoInspection.hazardousMaterials.batterySwollen ? 'YES (DANGER)' : 'No'}</strong> |{' '}
                        Leakage: <strong style={{ color: mongoInspection.hazardousMaterials.leakageDetected ? '#DC2626' : 'inherit' }}>{mongoInspection.hazardousMaterials.leakageDetected ? 'YES (DANGER)' : 'No'}</strong>
                      </div>
                    )}

                    {Array.isArray(mongoInspection.componentChecklist) && mongoInspection.componentChecklist.length > 0 && (
                      <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px', marginBottom: '12px' }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>Component Checklist</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
                          {mongoInspection.componentChecklist.map((item, idx) => (
                            <div key={idx} style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '6px', padding: '8px 10px', fontSize: '0.78rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                                <strong>{item.component}</strong>
                                <span style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  padding: '2px 6px',
                                  borderRadius: '8px',
                                  background: item.status === 'OPERATIONAL' ? '#D1FAE5' : item.status === 'DEGRADED' ? '#FEF3C7' : '#FEE2E2',
                                  color: item.status === 'OPERATIONAL' ? '#065F46' : item.status === 'DEGRADED' ? '#92400E' : '#991B1B',
                                }}>
                                  {item.status}
                                </span>
                              </div>
                              <div style={{ color: '#64748B', fontSize: '0.74rem' }}>{item.notes}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {mongoInspection.diagnostics && (
                      <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '10px', fontSize: '0.8rem', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                        <span><strong>Battery Wear:</strong> {mongoInspection.diagnostics.batteryWearPct ?? 0}%</span>
                        <span><strong>Thermal Throttling:</strong> {mongoInspection.diagnostics.thermalThrottling ? 'Yes' : 'No'}</span>
                        <span><strong>Power Draw:</strong> {mongoInspection.diagnostics.powerDrawWatts ?? 'N/A'}W</span>
                        {Array.isArray(mongoInspection.diagnostics.errorCodes) && mongoInspection.diagnostics.errorCodes.length > 0 && (
                          <span><strong>Codes:</strong> <code>{mongoInspection.diagnostics.errorCodes.join(', ')}</code></span>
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

      {/* TAB 3: RECOMMENDATION ENGINE */}
      {activeTab === 'recommendation' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Disposal Recommendation Engine Decision</h3>
            {recommendation && <RecommendationBadge type={recommendation.recommendation_type} />}
          </div>

          {recommendation ? (
            <div>
              <div style={{ background: '#F8FAFC', borderLeft: '4px solid #059669', padding: '16px', borderRadius: '0 8px 8px 0', marginBottom: '20px' }}>
                <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>SYSTEM RATIONALE</div>
                <p style={{ fontSize: '0.94rem', fontWeight: 600, color: '#0F172A', marginTop: '4px' }}>
                  {recommendation.reasoning}
                </p>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '8px' }}>
                  Confidence Score: <strong>{recommendation.confidence_score}%</strong> •
                  Repair-Cost/Value Ratio: <strong>{(parseFloat(recommendation.repair_cost_ratio || 0) * 100).toFixed(1)}%</strong> •
                  Evaluated: {new Date(recommendation.generated_at).toLocaleString()}
                </div>
              </div>

              <div style={{ fontSize: '0.82rem', color: '#64748B' }}>
                * EcoLedger uses an explainable rule hierarchy ensuring safety overrides (battery swelling, chemical leakage) precede financial/economic reuse evaluations.
              </div>
            </div>
          ) : (
            <p style={{ color: '#64748B', fontSize: '0.86rem' }}>
              No recommendation generated yet. Perform a technical inspection to trigger the recommendation engine.
            </p>
          )}
        </div>
      )}

      {/* TAB 4: REPAIRS */}
      {activeTab === 'repairs' && (
        <div>
          {repairs.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
              <p>No repair jobs recorded for this device.</p>
            </div>
          ) : (
            repairs.map((rep) => (
              <div key={rep.repair_id} className="card" style={{ marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{rep.repair_id}</span>
                    <span style={{ marginLeft: '12px', fontSize: '0.82rem', color: '#64748B' }}>
                      Assigned to {rep.technician_name}
                    </span>
                  </div>
                  <span style={{ padding: '3px 9px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 700, background: rep.status === 'COMPLETED' ? '#D1FAE5' : '#FEE2E2', color: rep.status === 'COMPLETED' ? '#047857' : '#B91C1C' }}>
                    {rep.status}
                  </span>
                </div>
                <div style={{ fontSize: '0.86rem', marginBottom: '8px' }}>
                  <strong>Problem:</strong> {rep.problem_description}
                </div>
                <div style={{ fontSize: '0.86rem', marginBottom: '8px' }}>
                  <strong>Parts Replaced:</strong> {rep.parts_replaced || 'None'}
                </div>
                <div style={{ fontSize: '0.86rem', color: '#475569' }}>
                  Cost: <strong className="tabular-nums">₹{parseFloat(rep.repair_cost || 0).toLocaleString('en-IN')}</strong> •
                  Started: {rep.start_date} • Completed: {rep.completion_date || 'In Progress'}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 5: TRANSFERS */}
      {activeTab === 'transfers' && (
        <div>
          {transfers.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
              <p>No custody transfers logged for this device.</p>
            </div>
          ) : (
            <div className="card">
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
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{trf.transfer_id}</td>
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
            </div>
          )}
        </div>
      )}

      {/* TAB 6: FINAL OUTCOME & BLOCKCHAIN */}
      {activeTab === 'outcome' && (
        <div>
          {disposal ? (
            <div className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#047857', marginBottom: '14px' }}>
                <ShieldCheck size={22} />
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800 }}>Certified Disposal & Polygon Blockchain Record</h3>
              </div>

              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: '10px', padding: '18px', marginBottom: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', fontSize: '0.86rem' }}>
                  <div><strong>Recycler Facility:</strong> {disposal.recycler_name} ({disposal.organization})</div>
                  <div><strong>License Number:</strong> {disposal.license_number}</div>
                  <div><strong>Disposal Method:</strong> {disposal.method}</div>
                  <div><strong>Execution Date:</strong> {disposal.disposal_date}</div>
                  <div><strong>Certificate Reference:</strong> <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{disposal.certificate_number}</span></div>
                  <div><strong>Verification Status:</strong> <span style={{ background: '#D1FAE5', color: '#065F46', padding: '2px 8px', borderRadius: '6px', fontWeight: 700 }}>{disposal.verification_status || 'ANCHORED'}</span></div>
                </div>

                <div style={{ marginTop: '14px', borderTop: '1px solid #A7F3D0', paddingTop: '12px' }}>
                  <div style={{ fontSize: '0.76rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Certificate SHA-256 Hash</div>
                  <div className="code-hash" style={{ background: '#FFFFFF', marginTop: '4px' }}>{disposal.certificate_hash}</div>
                </div>

                <div style={{ marginTop: '10px' }}>
                  <div style={{ fontSize: '0.76rem', color: '#047857', fontWeight: 700, textTransform: 'uppercase' }}>Polygon Blockchain Transaction Hash</div>
                  <div className="code-hash" style={{ background: '#FFFFFF', marginTop: '4px' }}>{disposal.on_chain_tx_hash}</div>
                </div>
              </div>

              <a
                href={certificateAPI.downloadPdfUrl(disposal.certificate_number || disposal.certificate_id)}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FileText size={16} />
                <span>Download Official Verified PDF Certificate</span>
              </a>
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
            <div className="card" style={{ textAlign: 'center', padding: '40px', color: '#64748B' }}>
              <p>Device has not yet reached a final terminal outcome (Donation, Recycling, or Special Disposal).</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 7: EVENT AUDIT TRAIL */}
      {activeTab === 'timeline' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '18px' }}>
            Chronological Lifecycle Events (Immutable Audit Log)
          </h3>

          <div style={{ position: 'relative', paddingLeft: '24px' }}>
            <div style={{ position: 'absolute', left: '7px', top: '8px', bottom: '8px', width: '2px', background: '#E2E8F0' }} />

            {lifecycleEvents.map((evt) => (
              <div key={evt.event_id} style={{ position: 'relative', marginBottom: '22px' }}>
                <div style={{ position: 'absolute', left: '-21px', top: '4px', width: '12px', height: '12px', borderRadius: '50%', background: '#059669', border: '2px solid #FFFFFF' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{evt.event_type.replace(/_/g, ' ')}</span>
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>{new Date(evt.timestamp).toLocaleString()}</span>
                  <span style={{ fontSize: '0.72rem', background: '#F1F5F9', padding: '2px 6px', borderRadius: '6px' }}>
                    {evt.from_status} → {evt.to_status}
                  </span>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#334155', marginTop: '4px' }}>{evt.details}</p>
                <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px' }}>
                  By: <strong>{evt.performed_by}</strong> • Hash: <span style={{ fontFamily: 'var(--font-mono)' }}>{evt.metadata_hash ? evt.metadata_hash.substring(0, 16) + '...' : 'N/A'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
