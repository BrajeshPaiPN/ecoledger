/**
 * EcoLedger Smart Disposal Recommendation Engine
 * Explainable, rule-based decision support system for e-waste lifecycle disposition.
 * Strictly avoids black-box heuristics; bases outcomes on transparent environmental
 * safety and circular-economy engineering principles.
 */

class RecommendationEngine {
  /**
   * Evaluate a device based on inspection data, registered specifications, and repair history.
   *
   * @param {Object} params
   * @param {Object} params.device - Relational device record (purchase_date, condition_score, estimated_value, etc.)
   * @param {Object} params.deviceType - Device type record (category, typical_lifespan_years, hazard_class)
   * @param {Object} params.inspection - Inspection record (overall_condition, physical, functional, battery_health_pct, repair_cost, current_val)
   * @param {Object} [params.mongoInspection] - Flexible technical inspection doc (hazardousMaterials, diagnostics)
   * @param {Array} [params.repairHistory] - Previous repair jobs list
   * @returns {Object} { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, evaluationTimestamp }
   */
  evaluate({ device, deviceType, inspection, mongoInspection = null, repairHistory = [] }) {
    const factors = [];
    let recommendationType = 'RECYCLE';
    let confidenceScore = 90.0;
    let reasoning = '';

    // 1. Calculate Device Age in Years
    let deviceAgeYears = 3.0; // default assumption
    if (device && device.purchase_date) {
      const pDate = new Date(device.purchase_date);
      const now = new Date();
      deviceAgeYears = Math.max(0.1, (now - pDate) / (1000 * 60 * 60 * 24 * 365.25));
    }
    const typicalLifespan = deviceType ? parseFloat(deviceType.typical_lifespan_years) : 5.0;
    const lifespanExceededRatio = deviceAgeYears / typicalLifespan;

    // 2. Financial Metrics: Repair-Cost/Value Ratio
    const repairCost = parseFloat(inspection.estimated_repair_cost || 0);
    const currentValue = parseFloat(inspection.estimated_current_value || device.estimated_value || 1);
    const repairCostRatio = currentValue > 0 ? (repairCost / currentValue) : 1.0;

    // 3. Condition and Battery Health
    const conditionScore = parseInt(device.condition_score || 5, 10);
    const batteryHealthPct = inspection.battery_health_pct !== null && inspection.battery_health_pct !== undefined
      ? parseInt(inspection.battery_health_pct, 10)
      : null;

    // 4. Hazardous Material & Safety Flags (Check both relational & MongoDB document)
    const isHazardousFlagged = Boolean(device.hazardous);
    const mongoHaz = mongoInspection ? mongoInspection.hazardousMaterials || {} : {};
    const batterySwollen = Boolean(mongoHaz.batterySwollen);
    const leakageDetected = Boolean(mongoHaz.leakageDetected);
    const toxicMetals = Boolean(mongoHaz.containsMercury || mongoHaz.radiationOrHeavyMetals);

    const previousRepairsCount = Array.isArray(repairHistory) ? repairHistory.length : 0;

    // Document evaluation factors
    factors.push({ factor: 'Device Age', value: `${deviceAgeYears.toFixed(1)} years (Typical: ${typicalLifespan} yrs)` });
    factors.push({ factor: 'Repair Cost / Residual Value Ratio', value: `${(repairCostRatio * 100).toFixed(1)}% (Repair: Rs. ${repairCost.toLocaleString()} / Value: Rs. ${currentValue.toLocaleString()})` });
    factors.push({ factor: 'Hardware Condition Score', value: `${conditionScore}/10` });
    if (batteryHealthPct !== null) {
      factors.push({ factor: 'Battery State of Health', value: `${batteryHealthPct}%` });
    }
    factors.push({ factor: 'Previous Repairs Count', value: `${previousRepairsCount}` });

    // =========================================================================
    // HIERARCHICAL RULE EVALUATION
    // =========================================================================

    // RULE 1: SAFETY FIRST - HAZARDOUS / SWOLLEN BATTERY / LEAKAGE
    if (isHazardousFlagged || batterySwollen || leakageDetected || toxicMetals) {
      recommendationType = 'SPECIAL DISPOSAL';
      confidenceScore = 100.0;
      const hazardTriggers = [];
      if (batterySwollen) hazardTriggers.push('Physical cell swelling detected (thermal runaway risk)');
      if (leakageDetected) hazardTriggers.push('Electrolyte or chemical leakage observed');
      if (toxicMetals) hazardTriggers.push('Regulated toxic heavy metals present');
      if (isHazardousFlagged) hazardTriggers.push('Device marked hazardous in institutional registry');

      reasoning = `SAFETY OVERRIDE MANDATED: ${hazardTriggers.join('; ')}. Under Schedule II of India E-Waste (Management) Rules 2022, this unit cannot be reused, repaired, or casually shredded. Must be quarantined and routed to an authorized specialized disposal facility.`;
      factors.push({ factor: 'Safety Override', value: hazardTriggers.join(', ') });
      return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
    }

    // RULE 2: IRREPARABLE / BEYOND ECONOMIC SALVAGE -> RECYCLE
    if (conditionScore <= 2 || lifespanExceededRatio >= 1.6 || repairCostRatio > 0.60 || previousRepairsCount >= 4) {
      recommendationType = 'RECYCLE';
      confidenceScore = 95.0;
      const reasons = [];
      if (repairCostRatio > 0.60) reasons.push(`Repair cost ratio ${(repairCostRatio * 100).toFixed(1)}% exceeds the 60.0% economic viability threshold`);
      if (conditionScore <= 2) reasons.push(`Critical physical/functional deterioration (condition score ${conditionScore}/10)`);
      if (lifespanExceededRatio >= 1.6) reasons.push(`Device age (${deviceAgeYears.toFixed(1)} yrs) is ${lifespanExceededRatio.toFixed(1)}x beyond expected lifespan`);
      if (previousRepairsCount >= 4) reasons.push(`High recurrent failure rate (${previousRepairsCount} previous repairs)`);

      reasoning = `RECOMMENDED FOR CERTIFIED RECYCLING: ${reasons.join('; ')}. Restoring this unit is economically unfeasible and technically unreliable. Precious metals (Au, Ag, Cu) and PCB components should be extracted via authorized CPCB/KSPCB recyclers.`;
      return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
    }

    // RULE 3: ECONOMICALLY SOUND REPAIR -> REPAIR
    if (repairCost > 0 && repairCostRatio <= 0.40 && conditionScore >= 4 && lifespanExceededRatio < 1.25) {
      recommendationType = 'REPAIR';
      confidenceScore = 94.0;
      reasoning = `RECOMMENDED FOR INTERNAL REPAIR: Estimated repair cost (Rs. ${repairCost.toLocaleString()}) represents only ${(repairCostRatio * 100).toFixed(1)}% of the current device value (Rs. ${currentValue.toLocaleString()}), comfortably below the 40.0% feasibility ceiling. The unit has significant operational life remaining.`;
      return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
    }

    // RULE 4: COMPONENT REPLACEMENT / OVERHAUL -> REFURBISH
    if (repairCost > 0 && repairCostRatio > 0.40 && repairCostRatio <= 0.60 && previousRepairsCount <= 2) {
      recommendationType = 'REFURBISH';
      confidenceScore = 88.0;
      reasoning = `RECOMMENDED FOR REFURBISHMENT: Repair-to-value ratio is ${(repairCostRatio * 100).toFixed(1)}% (intermediate range). With an overhaul or cosmetic/component refurbishment, this device can be upgraded to serve in secondary laboratories, administrative offices, or training kiosks.`;
      return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
    }

    // RULE 5: SOCIAL OUTREACH & DONATION -> DONATE
    if (conditionScore >= 7 && (repairCost === 0 || repairCostRatio <= 0.10) && deviceAgeYears >= 2.0) {
      recommendationType = 'DONATE';
      confidenceScore = 92.0;
      reasoning = `RECOMMENDED FOR COMMUNITY DONATION: Device is in sound working condition (Score: ${conditionScore}/10) with minimal or zero refurbishment needed. While superseded by newer institutional models, it is fully suitable for donation to rural schools, NGOs, or community educational centers under institutional CSR programs.`;
      return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
    }

    // RULE 6: PRIME OPERATIONAL STATUS -> REUSE
    if (conditionScore >= 8 && repairCost === 0 && (batteryHealthPct === null || batteryHealthPct >= 80)) {
      recommendationType = 'REUSE';
      confidenceScore = 98.0;
      reasoning = `RECOMMENDED FOR IMMEDIATE REUSE: Device is in prime condition (Score: ${conditionScore}/10) with 100% operational hardware and no defects. Immediately eligible for re-assignment within the institution to fulfill departmental equipment requests.`;
      return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
    }

    // Fallback default
    recommendationType = 'RECYCLE';
    confidenceScore = 85.0;
    reasoning = `Standard material recycling indicated based on balance of condition score (${conditionScore}/10) and lifecycle metrics.`;
    return { recommendationType, confidenceScore, repairCostRatio, reasoning, factors, generatedAt: new Date().toISOString() };
  }
}

module.exports = new RecommendationEngine();
