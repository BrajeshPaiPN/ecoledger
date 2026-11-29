const db = require('../database/dbAdapter');
const recommendationEngine = require('../services/recommendationEngine');

exports.getRecommendationByDevice = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const [rows] = await db.query(
      `SELECT r.*, i.inspection_date, i.overall_condition, i.estimated_repair_cost, i.estimated_current_value
       FROM recommendations r
       JOIN inspection_logs i ON r.inspection_id = i.inspection_id
       WHERE r.device_id = ?
       ORDER BY r.generated_at DESC
       LIMIT 1`,
      [deviceId]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, error: 'No recommendation found for this device.' });
    }

    res.json({ success: true, recommendation: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.simulateRecommendation = async (req, res) => {
  try {
    const {
      purchase_date,
      condition_score = 5,
      estimated_repair_cost = 0,
      estimated_current_value = 10000,
      typical_lifespan_years = 5.0,
      is_hazardous = false,
      battery_swollen = false,
      leakage_detected = false,
      previous_repairs_count = 0,
    } = req.body;

    const dummyDevice = {
      purchase_date: purchase_date || new Date(Date.now() - 3 * 365.25 * 24 * 3600 * 1000).toISOString(),
      condition_score,
      estimated_value: estimated_current_value,
      hazardous: is_hazardous,
    };

    const dummyType = {
      typical_lifespan_years,
      category: 'Simulated Device',
    };

    const dummyInspection = {
      estimated_repair_cost,
      estimated_current_value,
    };

    const dummyMongo = {
      hazardousMaterials: {
        batterySwollen: battery_swollen,
        leakageDetected: leakage_detected,
      },
    };

    const repairHistory = new Array(parseInt(previous_repairs_count || 0, 10)).fill({});

    const result = recommendationEngine.evaluate({
      device: dummyDevice,
      deviceType: dummyType,
      inspection: dummyInspection,
      mongoInspection: dummyMongo,
      repairHistory,
    });

    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.listAllRecommendations = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*, d.brand, d.model, d.serial_number, dt.category, dp.dept_name
       FROM recommendations r
       JOIN devices d ON r.device_id = d.device_id
       JOIN device_types dt ON d.type_id = dt.type_id
       JOIN departments dp ON d.dept_id = dp.dept_id
       ORDER BY r.generated_at DESC`
    );
    res.json({ success: true, count: rows.length, recommendations: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
