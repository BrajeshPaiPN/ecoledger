import React, { useState, useEffect } from 'react';
import { recommendationAPI } from '../services/api';
import { RecommendationBadge } from '../components/Badge';
import { Sparkles, Sliders, ShieldAlert, CheckCircle, Info, RefreshCw } from 'lucide-react';

export default function RecommendationDetails({ setActivePage, setSelectedDeviceId }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Simulation State
  const [simAge, setSimAge] = useState(3.5);
  const [simCondition, setSimCondition] = useState(6);
  const [simRepairCost, setSimRepairCost] = useState(4000);
  const [simValue, setSimValue] = useState(25000);
  const [simBatterySwollen, setSimBatterySwollen] = useState(false);
  const [simLeakage, setSimLeakage] = useState(false);
  const [simResult, setSimResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => {
    fetchRecommendations();
    runSimulation();
  }, []);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const res = await recommendationAPI.list();
      if (res.data.success) {
        setRecommendations(res.data.recommendations);
      }
    } catch (err) {
      console.error('Error fetching recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  const runSimulation = async () => {
    try {
      setSimulating(true);
      const res = await recommendationAPI.simulate({
        purchase_date: new Date(Date.now() - simAge * 365.25 * 24 * 3600 * 1000).toISOString(),
        condition_score: simCondition,
        estimated_repair_cost: simRepairCost,
        estimated_current_value: simValue,
        battery_swollen: simBatterySwollen,
        leakage_detected: simLeakage,
      });
      if (res.data.success) {
        setSimResult(res.data.result);
      }
    } catch (err) {
      console.error('Error simulating:', err);
    } finally {
      setSimulating(false);
    }
  };

  useEffect(() => {
    runSimulation();
  }, [simAge, simCondition, simRepairCost, simValue, simBatterySwollen, simLeakage]);

  return (
    <div>
      <div style={{ marginBottom: '22px' }}>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
          Smart Disposal Recommendation Engine
        </h2>
        <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
          Transparent, explainable decision support architecture. Prioritizes environmental safety and circular resource recovery over arbitrary disposal.
        </p>
      </div>

      {/* Interactive Simulation Sandbox Card */}
      <div className="card" style={{ background: 'linear-gradient(180deg, #FFFFFF, #F8FAFC)', border: '2px solid #E2E8F0', padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={20} color="#059669" />
            <h3 className="card-title">Interactive What-If Decision Simulator</h3>
          </div>
          <span style={{ fontSize: '0.76rem', background: '#ECFDF5', color: '#047857', padding: '4px 10px', borderRadius: '12px', fontWeight: 700 }}>
            Live Rule Evaluation
          </span>
        </div>

        <div className="grid-cols-2">
          {/* Controls Column */}
          <div>
            <div className="form-group">
              <label>Device Age: {simAge} Years (Lifespan Benchmark: 5.0 yrs)</label>
              <input
                type="range"
                min="0.5"
                max="10.0"
                step="0.5"
                value={simAge}
                onChange={(e) => setSimAge(parseFloat(e.target.value))}
              />
            </div>

            <div className="form-group">
              <label>Physical Condition Score: {simCondition} / 10</label>
              <input
                type="range"
                min="1"
                max="10"
                value={simCondition}
                onChange={(e) => setSimCondition(parseInt(e.target.value, 10))}
              />
            </div>

            <div className="grid-cols-2" style={{ marginBottom: 0 }}>
              <div className="form-group">
                <label>Estimated Repair Cost (INR)</label>
                <input
                  type="number"
                  min="0"
                  step="500"
                  value={simRepairCost}
                  onChange={(e) => setSimRepairCost(parseFloat(e.target.value || 0))}
                />
              </div>

              <div className="form-group">
                <label>Current Residual Value (INR)</label>
                <input
                  type="number"
                  min="500"
                  step="1000"
                  value={simValue}
                  onChange={(e) => setSimValue(parseFloat(e.target.value || 1))}
                />
              </div>
            </div>

            <div style={{ background: '#FFF1F2', padding: '12px', borderRadius: '8px', border: '1px solid #FECDD3' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#9F1239', marginBottom: '6px' }}>
                Safety Override Toggles
              </div>
              <div style={{ display: 'flex', gap: '16px', fontSize: '0.8rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={simBatterySwollen}
                    onChange={(e) => setSimBatterySwollen(e.target.checked)}
                    style={{ width: 'auto' }}
                  />
                  <span>Swollen Battery</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={simLeakage}
                    onChange={(e) => setSimLeakage(e.target.checked)}
                    style={{ width: 'auto' }}
                  />
                  <span>Electrolyte Leakage</span>
                </label>
              </div>
            </div>
          </div>

          {/* Outcome Display Column */}
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            {simResult ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>
                    Engine Outcome
                  </span>
                  <RecommendationBadge type={simResult.recommendationType} />
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '0.74rem', color: '#64748B' }}>REPAIR-COST / RESIDUAL RATIO</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A' }}>
                    {(simResult.repairCostRatio * 100).toFixed(1)}%
                  </div>
                </div>

                <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', fontSize: '0.82rem', color: '#334155', lineHeight: 1.5, borderLeft: '3px solid #059669' }}>
                  <strong>Rule Rationale:</strong> {simResult.reasoning}
                </div>
              </div>
            ) : (
              <p>Evaluating...</p>
            )}

            <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '14px', borderTop: '1px solid #E2E8F0', paddingTop: '8px' }}>
              Formula: <code>Ratio = Estimated Repair Cost / Current Device Value</code>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Rules Reference Box */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 className="card-title" style={{ marginBottom: '14px' }}>Hierarchical Rule Architecture</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', fontSize: '0.82rem' }}>
          <div style={{ background: '#FFE4E6', padding: '12px', borderRadius: '8px' }}>
            <strong style={{ color: '#BE123C' }}>1. SPECIAL DISPOSAL (Priority 1)</strong>
            <p style={{ marginTop: '4px', color: '#881337' }}>
              Triggers when battery swelling, toxic heavy metals (leaded CRT glass, mercury), or hazardous electrolyte leakage is detected. Takes precedence over all economics.
            </p>
          </div>

          <div style={{ background: '#CCFBF1', padding: '12px', borderRadius: '8px' }}>
            <strong style={{ color: '#0F766E' }}>2. RECYCLE (Priority 2)</strong>
            <p style={{ marginTop: '4px', color: '#134E4A' }}>
              Triggers when Repair-to-Value Ratio &gt; 60%, condition score &le; 2/10, age &gt; 1.6x typical lifespan, or 4+ previous failures. Dispatched for raw material recovery.
            </p>
          </div>

          <div style={{ background: '#DBEAFE', padding: '12px', borderRadius: '8px' }}>
            <strong style={{ color: '#1D4ED8' }}>3. REPAIR (Priority 3)</strong>
            <p style={{ marginTop: '4px', color: '#1E3A8A' }}>
              Triggers when functional faults exist, age is within normal lifespan, and Repair-to-Value Ratio &le; 40%. Work order dispatched to in-house technicians.
            </p>
          </div>

          <div style={{ background: '#F3E8FF', padding: '12px', borderRadius: '8px' }}>
            <strong style={{ color: '#7E22CE' }}>4. REFURBISH (Priority 4)</strong>
            <p style={{ marginTop: '4px', color: '#581C87' }}>
              Triggers when Repair-to-Value Ratio is between 40% and 60% with moderate hardware condition score (&ge; 4). Eligible for secondary lab reallocation.
            </p>
          </div>

          <div style={{ background: '#FEF9C3', padding: '12px', borderRadius: '8px' }}>
            <strong style={{ color: '#A16207' }}>5. DONATE (Priority 5)</strong>
            <p style={{ marginTop: '4px', color: '#713F12' }}>
              Triggers when condition &ge; 7/10, fully functional, minimal or zero repair needed, and unit has served 2+ years institutional service. Routed to rural outreach.
            </p>
          </div>

          <div style={{ background: '#DCFCE7', padding: '12px', borderRadius: '8px' }}>
            <strong style={{ color: '#15803D' }}>6. REUSE (Priority 6)</strong>
            <p style={{ marginTop: '4px', color: '#14532D' }}>
              Triggers when condition &ge; 8/10, flawless benchmark pass, and zero repairs needed. Instantly reallocated to active departments.
            </p>
          </div>
        </div>
      </div>

      {/* Historical Recommendations Log */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Historical Recommendation Audit Log ({recommendations.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Device</th>
                <th>Department</th>
                <th>Action</th>
                <th>Confidence</th>
                <th>Ratio</th>
                <th>Rationale</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {recommendations.map((r) => (
                <tr key={r.reco_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{r.reco_id}</td>
                  <td>
                    <button
                      onClick={() => {
                        setSelectedDeviceId(r.device_id);
                        setActivePage('device-details');
                      }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', padding: 0 }}
                    >
                      <div style={{ fontWeight: 600, color: '#059669' }}>{r.device_id}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{r.brand} {r.model}</div>
                    </button>
                  </td>
                  <td>{r.dept_name}</td>
                  <td><RecommendationBadge type={r.recommendation_type} /></td>
                  <td style={{ fontWeight: 600 }}>{r.confidence_score}%</td>
                  <td style={{ fontWeight: 600 }}>{(parseFloat(r.repair_cost_ratio || 0) * 100).toFixed(1)}%</td>
                  <td style={{ fontSize: '0.8rem', maxWidth: '300px' }}>{r.reasoning}</td>
                  <td style={{ fontSize: '0.75rem', color: '#64748B' }}>{new Date(r.generated_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
