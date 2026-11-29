const db = require('../database/dbAdapter');
const recommendationEngine = require('../services/recommendationEngine');
const lifecycleService = require('../services/lifecycleService');

exports.submitInspection = async (req, res) => {
  try {
    const {
      device_id,
      technician_id,
      inspection_date,
      overall_condition,
      physical_condition,
      functional_condition,
      battery_health_pct,
      estimated_repair_cost = 0,
      estimated_current_value = 0,
      remarks = '',
      // MongoDB flexible document fields
      hardware_specs = {},
      component_checklist = [],
      hazardous_materials = {},
      diagnostics = {},
      photos = [],
      technician_observations = '',
    } = req.body;

    if (!device_id || !overall_condition || !physical_condition || !functional_condition) {
      return res.status(400).json({
        success: false,
        error: 'Missing required inspection parameters (device_id, conditions).',
      });
    }

    // Resolve technician ID if user is technician
    let techId = technician_id;
    if (!techId && req.user && req.user.role === 'TECHNICIAN') {
      const [techRows] = await db.query('SELECT technician_id FROM technicians WHERE user_id = ?', [req.user.user_id]);
      if (techRows && techRows.length > 0) {
        techId = techRows[0].technician_id;
      }
    }
    if (!techId) {
      techId = 'TECH-001'; // Default fallback
    }

    // 1. Calculate ratio
    const repairCost = parseFloat(estimated_repair_cost || 0);
    const currentValue = parseFloat(estimated_current_value || 0);
    const repairCostRatio = currentValue > 0 ? (repairCost / currentValue) : 0;

    // 2. Insert into relational inspection_logs
    const inspectionId = 'INSP-' + Date.now().toString().slice(-6);
    await db.query(
      `INSERT INTO inspection_logs 
       (inspection_id, device_id, technician_id, inspection_date, overall_condition, physical_condition, functional_condition, battery_health_pct, estimated_repair_cost, estimated_current_value, repair_cost_ratio, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        inspectionId,
        device_id,
        techId,
        inspection_date || new Date().toISOString().split('T')[0],
        overall_condition,
        physical_condition,
        functional_condition,
        battery_health_pct !== undefined ? battery_health_pct : null,
        repairCost,
        currentValue,
        repairCostRatio,
        remarks,
      ]
    );

    // 3. Save flexible technical document in MongoDB
    const mongoDoc = await db.saveInspectionDoc({
      deviceId: device_id,
      inspectionId,
      hardwareSpecs: hardware_specs,
      componentChecklist: component_checklist,
      hazardousMaterials: hazardous_materials,
      diagnostics,
      photos,
      technicianObservations: technician_observations || remarks,
    });

    // 4. Fetch device and type for recommendation evaluation
    const [devRows] = await db.query('SELECT * FROM devices WHERE device_id = ?', [device_id]);
    const device = devRows[0];
    const [typeRows] = await db.query('SELECT * FROM device_types WHERE type_id = ?', [device.type_id]);
    const deviceType = typeRows[0];
    const [repRows] = await db.query('SELECT * FROM repair_jobs WHERE device_id = ?', [device_id]);

    // 5. Evaluate Recommendation Engine
    const reco = recommendationEngine.evaluate({
      device,
      deviceType,
      inspection: {
        estimated_repair_cost: repairCost,
        estimated_current_value: currentValue,
        battery_health_pct,
      },
      mongoInspection: mongoDoc,
      repairHistory: repRows,
    });

    // 6. Save Recommendation in Relational Store
    const recoId = 'REC-' + Date.now().toString().slice(-6);
    await db.query(
      `INSERT INTO recommendations 
       (reco_id, device_id, inspection_id, recommendation_type, confidence_score, repair_cost_ratio, reasoning)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        recoId,
        device_id,
        inspectionId,
        reco.recommendationType,
        reco.confidenceScore,
        reco.repairCostRatio,
        reco.reasoning,
      ]
    );

    // 7. Transition device status to INSPECTED and log lifecycle event
    await lifecycleService.transitionDeviceStatus({
      deviceId: device_id,
      toStatus: 'INSPECTED',
      eventType: 'INSPECTION_COMPLETED',
      performedBy: req.user ? req.user.full_name : 'Technician',
      details: `Inspection completed: ${overall_condition} condition. Engine recommended: ${reco.recommendationType}`,
      user: req.user,
    });

    res.status(201).json({
      success: true,
      message: 'Inspection recorded and smart recommendation generated.',
      inspectionId,
      recommendation: {
        recoId,
        recommendationType: reco.recommendationType,
        confidenceScore: reco.confidenceScore,
        repairCostRatio: reco.repairCostRatio,
        reasoning: reco.reasoning,
        factors: reco.factors,
      },
      mongoDocumentId: mongoDoc._id || inspectionId,
    });
  } catch (err) {
    console.error('[inspectionController.submitInspection]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getInspectionByDevice = async (req, res) => {
  try {
    const { deviceId } = req.params;
    const [rows] = await db.query(
      `SELECT i.*, t.name as technician_name, t.specialization
       FROM inspection_logs i
       LEFT JOIN technicians t ON i.technician_id = t.technician_id
       WHERE i.device_id = ?
       ORDER BY i.inspection_date DESC`,
      [deviceId]
    );
    const mongoDoc = await db.getInspectionDocByDevice(deviceId);

    res.json({
      success: true,
      inspections: rows,
      mongoInspection: mongoDoc,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
