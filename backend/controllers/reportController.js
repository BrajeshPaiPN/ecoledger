const db = require('../database/dbAdapter');
const {
  GLOBAL_AND_CPCB_BENCHMARKS,
  DEVICE_ENVIRONMENTAL_PROFILES,
} = require('../data/environmentalBenchmarks');

function computeEsgAndTrends(devices, repairs, departments, types) {
  const circularStatuses = new Set(['REPAIRED', 'DONATED', 'RECYCLED', 'SPECIAL_DISPOSAL']);
  const lifeExtensionStatuses = new Set(['REPAIRED', 'DONATED']);
  const recoveryStatuses = new Set(['RECYCLED', 'SPECIAL_DISPOSAL']);

  let totalEwasteWeightKg = 0;
  let divertedWeightKg = 0;
  let co2AvoidedKg = 0;
  let goldMg = 0;
  let silverMg = 0;
  let copperG = 0;
  let aluminumG = 0;
  let palladiumMg = 0;
  let estimatedMaterialValueINR = 0;
  let divertedCount = 0;
  let hazardousSafelyContainedCount = 0;

  // Map category breakdown for /reports/esg
  const categoryEsgMap = {};
  types.forEach((t) => {
    const prof = DEVICE_ENVIRONMENTAL_PROFILES[t.type_id] || {};
    categoryEsgMap[t.type_id] = {
      type_id: t.type_id,
      category: t.category,
      cpcbCode: prof.cpcbCode || 'ITEW',
      scheduleCategory: prof.scheduleCategory || t.category,
      totalUnits: 0,
      divertedUnits: 0,
      totalWeightKg: 0,
      co2AvoidedKg: 0,
      goldGrams: 0,
      silverGrams: 0,
      copperKg: 0,
      recoveryValueINR: 0,
    };
  });

  // Department scorecard map
  const deptScoreMap = {};
  departments.forEach((dp) => {
    deptScoreMap[dp.dept_id] = {
      dept_id: dp.dept_id,
      dept_name: dp.dept_name,
      building: dp.building,
      totalDevices: 0,
      totalAssetValue: 0,
      hazardousCount: 0,
      conditionSum: 0,
      circularCount: 0,
      co2SavedKg: 0,
    };
  });

  // Monthly trend buckets (last 12 months: Dec 2025 – Nov 2026)
  const monthBuckets = {};
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const anchorMonths = [
    '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05',
    '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11',
  ];
  anchorMonths.forEach((ym) => {
    const [y, m] = ym.split('-');
    monthBuckets[ym] = {
      month: ym,
      label: `${monthNames[parseInt(m, 10) - 1]} ${y.slice(-2)}`,
      registered: 0,
      repaired: 0,
      donated: 0,
      recycled: 0,
      specialDisposal: 0,
    };
  });

  devices.forEach((d) => {
    const prof = DEVICE_ENVIRONMENTAL_PROFILES[d.type_id] || {
      avgWeightKg: 5.0,
      embodiedCo2Kg: 200.0,
      recyclingCo2SavedKg: 20.0,
      metalsRecovered: { goldMg: 100, silverMg: 400, copperG: 200, aluminumG: 400, palladiumMg: 30 },
      estimatedRecoveryValueINR: 1500,
    };

    const weight = prof.avgWeightKg;
    totalEwasteWeightKg += weight;

    let deviceCo2 = 0;
    const isDiverted = circularStatuses.has(d.current_status);
    if (isDiverted) {
      divertedWeightKg += weight;
      divertedCount++;
    }

    if (lifeExtensionStatuses.has(d.current_status)) {
      deviceCo2 = prof.embodiedCo2Kg;
    } else if (recoveryStatuses.has(d.current_status)) {
      deviceCo2 = prof.recyclingCo2SavedKg;
      goldMg += prof.metalsRecovered.goldMg;
      silverMg += prof.metalsRecovered.silverMg;
      copperG += prof.metalsRecovered.copperG;
      aluminumG += prof.metalsRecovered.aluminumG;
      palladiumMg += prof.metalsRecovered.palladiumMg;
      estimatedMaterialValueINR += prof.estimatedRecoveryValueINR;
    } else if (d.current_status === 'INSPECTED') {
      deviceCo2 = prof.embodiedCo2Kg * 0.15; // staged for circularity
    }
    co2AvoidedKg += deviceCo2;

    if (d.hazardous && (d.current_status === 'SPECIAL_DISPOSAL' || d.current_status === 'RECYCLED')) {
      hazardousSafelyContainedCount++;
    }

    // Category aggregation
    if (categoryEsgMap[d.type_id]) {
      const ce = categoryEsgMap[d.type_id];
      ce.totalUnits++;
      if (isDiverted) ce.divertedUnits++;
      ce.totalWeightKg = Number((ce.totalWeightKg + weight).toFixed(2));
      ce.co2AvoidedKg = Number((ce.co2AvoidedKg + deviceCo2).toFixed(1));
      if (recoveryStatuses.has(d.current_status)) {
        ce.goldGrams = Number((ce.goldGrams + prof.metalsRecovered.goldMg / 1000).toFixed(3));
        ce.silverGrams = Number((ce.silverGrams + prof.metalsRecovered.silverMg / 1000).toFixed(3));
        ce.copperKg = Number((ce.copperKg + prof.metalsRecovered.copperG / 1000).toFixed(3));
        ce.recoveryValueINR += prof.estimatedRecoveryValueINR;
      }
    }

    // Department aggregation
    if (deptScoreMap[d.dept_id]) {
      const ds = deptScoreMap[d.dept_id];
      ds.totalDevices++;
      ds.totalAssetValue += parseFloat(d.estimated_value || 0);
      if (d.hazardous) ds.hazardousCount++;
      ds.conditionSum += parseInt(d.condition_score || 5, 10);
      if (isDiverted) ds.circularCount++;
      ds.co2SavedKg += deviceCo2;
    }

    // Monthly bucket
    const ym = d.created_at ? String(d.created_at).slice(0, 7) : '2026-11';
    const targetBucket = monthBuckets[ym] || monthBuckets['2026-11'];
    targetBucket.registered++;
    if (d.current_status === 'REPAIRED') targetBucket.repaired++;
    if (d.current_status === 'DONATED') targetBucket.donated++;
    if (d.current_status === 'RECYCLED') targetBucket.recycled++;
    if (d.current_status === 'SPECIAL_DISPOSAL') targetBucket.specialDisposal++;
  });

  // Repair savings = value of repaired devices - repair expenses on completed jobs
  const repairedValue = devices
    .filter((d) => d.current_status === 'REPAIRED')
    .reduce((sum, d) => sum + parseFloat(d.estimated_value || 0), 0);
  const completedRepairSpend = repairs
    .filter((r) => r.status === 'COMPLETED')
    .reduce((sum, r) => sum + parseFloat(r.repair_cost || 0), 0);
  const repairSavingsINR = Math.max(0, repairedValue - completedRepairSpend);

  const diversionRatePct = devices.length > 0 ? Number(((divertedCount / devices.length) * 100).toFixed(1)) : 0;
  const treesEquivalent = Math.round(co2AvoidedKg / GLOBAL_AND_CPCB_BENCHMARKS.co2PerTreePerYearKg);

  const departmentScorecard = Object.values(deptScoreMap)
    .map((ds) => ({
      dept_id: ds.dept_id,
      dept_name: ds.dept_name,
      building: ds.building,
      totalDevices: ds.totalDevices,
      totalAssetValue: Number(ds.totalAssetValue.toFixed(2)),
      hazardousCount: ds.hazardousCount,
      avgCondition: ds.totalDevices > 0 ? Number((ds.conditionSum / ds.totalDevices).toFixed(1)) : 0,
      circularCount: ds.circularCount,
      circularityRatePct: ds.totalDevices > 0 ? Number(((ds.circularCount / ds.totalDevices) * 100).toFixed(1)) : 0,
      co2SavedKg: Number(ds.co2SavedKg.toFixed(1)),
    }))
    .sort((a, b) => b.totalDevices - a.totalDevices);

  return {
    esgMetrics: {
      totalEwasteWeightKg: Number(totalEwasteWeightKg.toFixed(1)),
      divertedWeightKg: Number(divertedWeightKg.toFixed(1)),
      diversionRatePct,
      co2AvoidedKg: Number(co2AvoidedKg.toFixed(1)),
      treesEquivalent,
      repairSavingsINR: Number(repairSavingsINR.toFixed(0)),
      hazardousSafelyContainedCount,
      metalsRecovered: {
        goldGrams: Number((goldMg / 1000).toFixed(2)),
        silverGrams: Number((silverMg / 1000).toFixed(2)),
        copperKg: Number((copperG / 1000).toFixed(2)),
        aluminumKg: Number((aluminumG / 1000).toFixed(2)),
        palladiumGrams: Number((palladiumMg / 1000).toFixed(2)),
        estimatedMaterialValueINR,
      },
    },
    monthlyTrends: Object.values(monthBuckets),
    departmentScorecard,
    categoryCompliance: Object.values(categoryEsgMap),
    globalBenchmarks: GLOBAL_AND_CPCB_BENCHMARKS,
  };
}

exports.getDashboardSummary = async (req, res) => {
  try {
    const [devices] = await db.query('SELECT * FROM devices');
    const [repairs] = await db.query('SELECT * FROM repair_jobs');
    const [donations] = await db.query('SELECT * FROM donations');
    const [recommendations] = await db.query('SELECT * FROM recommendations');
    const [departments] = await db.query('SELECT * FROM departments');
    const [types] = await db.query('SELECT * FROM device_types');
    const [certificates] = await db.query('SELECT * FROM disposal_certificates');

    const totalDevices = devices.length;
    const awaitingInspection = devices.filter((d) => d.current_status === 'REGISTERED' || d.current_status === 'COLLECTED').length;
    const underRepair = devices.filter((d) => d.current_status === 'UNDER_REPAIR').length;
    const repaired = devices.filter((d) => d.current_status === 'REPAIRED').length;
    const inspected = devices.filter((d) => d.current_status === 'INSPECTED').length;
    const readyForDisposal = devices.filter((d) => d.current_status === 'READY_FOR_DISPOSAL').length;
    const donated = donations.length;
    const recycled = devices.filter((d) => d.current_status === 'RECYCLED').length;
    const specialDisposal = devices.filter((d) => d.current_status === 'SPECIAL_DISPOSAL').length;

    const totalAssetValue = devices.reduce((sum, d) => sum + parseFloat(d.estimated_value || 0), 0);
    const totalRepairExpenses = repairs.reduce((sum, r) => sum + parseFloat(r.repair_cost || 0), 0);
    const blockchainVerifiedCount = certificates.filter(
      (c) => c.verification_status === 'VERIFIED' || c.verification_status === 'ANCHORED'
    ).length;

    const statusCounts = {};
    devices.forEach((d) => {
      statusCounts[d.current_status] = (statusCounts[d.current_status] || 0) + 1;
    });

    const deptMap = {};
    departments.forEach((dp) => {
      deptMap[dp.dept_id] = dp.dept_name;
    });
    const deptCounts = {};
    devices.forEach((d) => {
      const name = deptMap[d.dept_id] || d.dept_id;
      deptCounts[name] = (deptCounts[name] || 0) + 1;
    });

    const typeMap = {};
    types.forEach((t) => {
      typeMap[t.type_id] = t.category;
    });
    const categoryCounts = {};
    devices.forEach((d) => {
      const cat = typeMap[d.type_id] || d.type_id;
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    const recoCounts = {
      REUSE: 0,
      REPAIR: 0,
      REFURBISH: 0,
      DONATE: 0,
      RECYCLE: 0,
      'SPECIAL DISPOSAL': 0,
    };
    recommendations.forEach((r) => {
      if (recoCounts[r.recommendation_type] !== undefined) {
        recoCounts[r.recommendation_type]++;
      }
    });

    const analytics = computeEsgAndTrends(devices, repairs, departments, types);

    res.json({
      success: true,
      summary: {
        totalDevices,
        awaitingInspection,
        inspected,
        underRepair,
        repaired,
        readyForDisposal,
        donated,
        recycled,
        specialDisposal,
        totalAssetValue,
        totalRepairExpenses,
        blockchainVerifiedCount,
      },
      distributions: {
        status: statusCounts,
        department: deptCounts,
        category: categoryCounts,
        recommendations: recoCounts,
      },
      esgMetrics: analytics.esgMetrics,
      monthlyTrends: analytics.monthlyTrends,
      departmentScorecard: analytics.departmentScorecard,
      globalBenchmarks: analytics.globalBenchmarks,
    });
  } catch (err) {
    console.error('[reportController.getDashboardSummary]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getEsgComplianceReport = async (req, res) => {
  try {
    const [devices] = await db.query('SELECT * FROM devices');
    const [repairs] = await db.query('SELECT * FROM repair_jobs');
    const [departments] = await db.query('SELECT * FROM departments');
    const [types] = await db.query('SELECT * FROM device_types');

    const analytics = computeEsgAndTrends(devices, repairs, departments, types);

    res.json({
      success: true,
      esgMetrics: analytics.esgMetrics,
      categoryCompliance: analytics.categoryCompliance,
      departmentScorecard: analytics.departmentScorecard,
      monthlyTrends: analytics.monthlyTrends,
      globalBenchmarks: analytics.globalBenchmarks,
    });
  } catch (err) {
    console.error('[reportController.getEsgComplianceReport]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getFilteredLifecycleReport = async (req, res) => {
  try {
    const { department, category, status, startDate, endDate } = req.query;

    let query = `
      SELECT d.device_id, d.serial_number, d.brand, d.model, d.purchase_date,
             d.current_status, d.condition_score, d.estimated_value, d.hazardous,
             dt.category, dt.hazard_class,
             dp.dept_name, dp.building,
             (SELECT recommendation_type FROM recommendations WHERE device_id = d.device_id ORDER BY generated_at DESC LIMIT 1) as recommendation,
             (SELECT certificate_number FROM disposals dsp JOIN disposal_certificates c ON dsp.disposal_id = c.disposal_id WHERE dsp.device_id = d.device_id LIMIT 1) as certificate_number
      FROM devices d
      JOIN device_types dt ON d.type_id = dt.type_id
      JOIN departments dp ON d.dept_id = dp.dept_id
      WHERE 1=1
    `;
    const params = [];

    if (department) {
      query += ' AND d.dept_id = ?';
      params.push(department);
    }
    if (category) {
      query += ' AND d.type_id = ?';
      params.push(category);
    }
    if (status) {
      query += ' AND d.current_status = ?';
      params.push(status);
    }
    if (startDate) {
      query += ' AND d.created_at >= ?';
      params.push(startDate);
    }
    if (endDate) {
      query += ' AND d.created_at <= ?';
      params.push(endDate);
    }

    query += ' ORDER BY d.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
