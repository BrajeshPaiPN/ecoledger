const db = require('../database/dbAdapter');
const lifecycleService = require('../services/lifecycleService');

exports.listRepairJobs = async (req, res) => {
  try {
    const { status, technician_id } = req.query;
    let query = `
      SELECT r.*, d.brand, d.model, d.serial_number, d.dept_id, dp.dept_name,
             t.name as technician_name, t.specialization
      FROM repair_jobs r
      JOIN devices d ON r.device_id = d.device_id
      JOIN departments dp ON d.dept_id = dp.dept_id
      LEFT JOIN technicians t ON r.technician_id = t.technician_id
      WHERE 1=1
    `;
    const params = [];
    if (status) {
      query += ' AND r.status = ?';
      params.push(status);
    }
    if (technician_id) {
      query += ' AND r.technician_id = ?';
      params.push(technician_id);
    }
    query += ' ORDER BY r.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, count: rows.length, repairs: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createRepairJob = async (req, res) => {
  try {
    const {
      device_id,
      technician_id,
      problem_description,
      repair_cost = 0,
      start_date,
      remarks = '',
    } = req.body;

    if (!device_id || !problem_description) {
      return res.status(400).json({ success: false, error: 'Device ID and problem description are required.' });
    }

    let techId = technician_id;
    if (!techId && req.user && req.user.role === 'TECHNICIAN') {
      const [tRows] = await db.query('SELECT technician_id FROM technicians WHERE user_id = ?', [req.user.user_id]);
      if (tRows && tRows.length > 0) techId = tRows[0].technician_id;
    }
    if (!techId) techId = 'TECH-001';

    const repairId = 'REP-' + Date.now().toString().slice(-6);

    await db.query(
      `INSERT INTO repair_jobs (repair_id, device_id, technician_id, problem_description, parts_replaced, repair_cost, post_condition, status, start_date, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        repairId,
        device_id,
        techId,
        problem_description,
        '',
        repair_cost,
        'UNDER_DIAGNOSTICS',
        'IN_PROGRESS',
        start_date || new Date().toISOString().split('T')[0],
        remarks,
      ]
    );

    // Transition device to UNDER_REPAIR
    await lifecycleService.transitionDeviceStatus({
      deviceId: device_id,
      toStatus: 'UNDER_REPAIR',
      eventType: 'REPAIR_INITIATED',
      performedBy: req.user ? req.user.full_name : 'Technician',
      details: `Repair job ${repairId} created. Assigned to ${techId}. Problem: ${problem_description}`,
      user: req.user,
    });

    res.status(201).json({ success: true, message: 'Repair job created.', repairId });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateRepairStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      status, // 'COMPLETED', 'FAILED', 'IN_PROGRESS'
      parts_replaced,
      repair_cost,
      post_condition = 'GOOD',
      completion_date,
      remarks = '',
      // MongoDB Doc attributes
      diagnostic_steps = [],
      parts_replaced_details = [],
      quality_assurance_checklist = [],
      bench_test_duration_minutes = 60,
      post_repair_thermals_celsius = 65,
    } = req.body;

    // 1. Fetch current job
    const [rows] = await db.query('SELECT * FROM repair_jobs WHERE repair_id = ?', [id]);
    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Repair job not found.' });
    }
    const job = rows[0];

    // 2. Update relational repair job
    await db.query(
      `UPDATE repair_jobs 
       SET status = ?, parts_replaced = ?, repair_cost = ?, post_condition = ?, completion_date = ?, remarks = ?
       WHERE repair_id = ?`,
      [
        status,
        parts_replaced || job.parts_replaced,
        repair_cost !== undefined ? repair_cost : job.repair_cost,
        post_condition,
        completion_date || (status === 'COMPLETED' ? new Date().toISOString().split('T')[0] : null),
        remarks,
        id,
      ]
    );

    // 3. Save detailed repair QA doc in MongoDB
    await db.saveRepairDoc({
      deviceId: job.device_id,
      repairId: id,
      technicianId: job.technician_id,
      diagnosticSteps: diagnostic_steps,
      partsReplacedDetails: parts_replaced_details,
      qualityAssuranceChecklist: quality_assurance_checklist,
      benchTestDurationMinutes: bench_test_duration_minutes,
      postRepairThermalsCelsius: post_repair_thermals_celsius,
      notes: remarks,
    });

    // 4. Update Device status accordingly
    if (status === 'COMPLETED') {
      await lifecycleService.transitionDeviceStatus({
        deviceId: job.device_id,
        toStatus: 'REPAIRED',
        eventType: 'REPAIR_COMPLETED',
        performedBy: req.user ? req.user.full_name : 'Technician',
        details: `Repair ${id} completed. Post-condition: ${post_condition}. Parts replaced: ${parts_replaced || 'Standard overhaul'}`,
        user: req.user,
      });
    } else if (status === 'FAILED') {
      await lifecycleService.transitionDeviceStatus({
        deviceId: job.device_id,
        toStatus: 'READY_FOR_DISPOSAL',
        eventType: 'REPAIR_UNSUCCESSFUL',
        performedBy: req.user ? req.user.full_name : 'Technician',
        details: `Repair ${id} failed. Unit marked ready for certified disposal.`,
        user: req.user,
      });
    }

    res.json({ success: true, message: `Repair job marked as ${status}.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getRepairJobById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await db.query(
      `SELECT r.*, d.brand, d.model, d.serial_number, dp.dept_name, t.name as technician_name
       FROM repair_jobs r
       JOIN devices d ON r.device_id = d.device_id
       JOIN departments dp ON d.dept_id = dp.dept_id
       LEFT JOIN technicians t ON r.technician_id = t.technician_id
       WHERE r.repair_id = ?`,
      [id]
    );
    if (!rows || rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Repair job not found.' });
    }

    const mongoRepairDoc = await db.getRepairDoc(id);

    res.json({ success: true, repair: rows[0], mongoRepairDoc });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
