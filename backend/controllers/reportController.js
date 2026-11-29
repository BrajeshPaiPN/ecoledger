const db = require('../database/dbAdapter');

exports.getDashboardSummary = async (req, res) => {
  try {
    const [devices] = await db.query('SELECT * FROM devices');
    const [repairs] = await db.query('SELECT * FROM repair_jobs');
    const [donations] = await db.query('SELECT * FROM donations');
    const [disposals] = await db.query('SELECT * FROM disposals');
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

    // Financial Metrics
    const totalAssetValue = devices.reduce((sum, d) => sum + parseFloat(d.estimated_value || 0), 0);
    const totalRepairExpenses = repairs.reduce((sum, r) => sum + parseFloat(r.repair_cost || 0), 0);
    const blockchainVerifiedCount = certificates.filter((c) => c.verification_status === 'VERIFIED' || c.verification_status === 'ANCHORED').length;

    // Lifecycle Status Distribution
    const statusCounts = {};
    devices.forEach((d) => {
      statusCounts[d.current_status] = (statusCounts[d.current_status] || 0) + 1;
    });

    // Department Distribution
    const deptMap = {};
    departments.forEach((dp) => { deptMap[dp.dept_id] = dp.dept_name; });
    const deptCounts = {};
    devices.forEach((d) => {
      const name = deptMap[d.dept_id] || d.dept_id;
      deptCounts[name] = (deptCounts[name] || 0) + 1;
    });

    // Category Distribution
    const typeMap = {};
    types.forEach((t) => { typeMap[t.type_id] = t.category; });
    const categoryCounts = {};
    devices.forEach((d) => {
      const cat = typeMap[d.type_id] || d.type_id;
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    // Recommendation Outcomes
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
    });
  } catch (err) {
    console.error('[reportController.getDashboardSummary]', err);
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
