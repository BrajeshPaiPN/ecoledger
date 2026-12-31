const QRCode = require('qrcode');
const db = require('../database/dbAdapter');
const lifecycleService = require('../services/lifecycleService');

exports.listDevices = async (req, res) => {
  try {
    const { department, status, category, search } = req.query;

    let query = `
      SELECT d.*, dt.category, dt.hazard_class, dp.dept_name, dp.building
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
    if (status) {
      query += ' AND d.current_status = ?';
      params.push(status);
    }
    if (category) {
      query += ' AND d.type_id = ?';
      params.push(category);
    }
    if (search) {
      query += ' AND (d.device_id LIKE ? OR d.serial_number LIKE ? OR d.model LIKE ? OR d.brand LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    query += ' ORDER BY d.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, count: rows.length, devices: rows });
  } catch (err) {
    console.error('[deviceController.listDevices]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getDeviceById = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Core Device
    const [devRows] = await db.query(
      `SELECT d.*, dt.category, dt.typical_lifespan_years, dt.hazard_class, dt.description as type_desc,
              dp.dept_name, dp.building, dp.contact_person, dp.contact_email
       FROM devices d
       JOIN device_types dt ON d.type_id = dt.type_id
       JOIN departments dp ON d.dept_id = dp.dept_id
       WHERE d.device_id = ?`,
      [id]
    );

    if (!devRows || devRows.length === 0) {
      return res.status(404).json({ success: false, error: `Device '${id}' not found.` });
    }
    const device = devRows[0];

    // 2. Collection Event
    const [colRows] = await db.query('SELECT * FROM collections WHERE device_id = ?', [id]);

    // 3. Inspections
    const [inspRows] = await db.query(
      `SELECT i.*, t.name as technician_name, t.specialization 
       FROM inspection_logs i
       LEFT JOIN technicians t ON i.technician_id = t.technician_id
       WHERE i.device_id = ?
       ORDER BY i.inspection_date DESC`,
      [id]
    );

    // 4. Recommendation
    const [recoRows] = await db.query('SELECT * FROM recommendations WHERE device_id = ? ORDER BY generated_at DESC LIMIT 1', [id]);

    // 5. Repair Jobs
    const [repRows] = await db.query(
      `SELECT r.*, t.name as technician_name 
       FROM repair_jobs r
       LEFT JOIN technicians t ON r.technician_id = t.technician_id
       WHERE r.device_id = ?
       ORDER BY r.start_date DESC`,
      [id]
    );

    // 6. Transfers
    const [trfRows] = await db.query('SELECT * FROM transfers WHERE device_id = ? ORDER BY transfer_date DESC', [id]);

    // 7. Donation or Disposal
    const [donRows] = await db.query('SELECT * FROM donations WHERE device_id = ?', [id]);
    const [dspRows] = await db.query(
      `SELECT d.*, r.name as recycler_name, r.organization, r.license_number,
              c.certificate_number, c.verification_status, c.block_number, c.contract_address
       FROM disposals d
       LEFT JOIN recyclers r ON d.recycler_id = r.recycler_id
       LEFT JOIN disposal_certificates c ON d.disposal_id = c.disposal_id
       WHERE d.device_id = ?`,
      [id]
    );

    // 8. Lifecycle Event History
    const [evtRows] = await db.query('SELECT * FROM lifecycle_events WHERE device_id = ? ORDER BY timestamp DESC', [id]);

    // 9. Flexible MongoDB Technical Inspection Document
    const mongoInspection = await db.getInspectionDocByDevice(id);

    res.json({
      success: true,
      device,
      collection: colRows[0] || null,
      inspections: inspRows,
      recommendation: recoRows[0] || null,
      repairs: repRows,
      transfers: trfRows,
      donation: donRows[0] || null,
      disposal: dspRows[0] || null,
      lifecycleEvents: evtRows,
      mongoInspection,
    });
  } catch (err) {
    console.error('[deviceController.getDeviceById]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.registerDevice = async (req, res) => {
  try {
    const {
      serial_number,
      brand,
      model,
      purchase_date,
      dept_id,
      type_id,
      condition_score = 7,
      estimated_value = 0,
      hazardous = false,
      initial_condition = 'GOOD',
      location = 'Intake Store Room',
      remarks = '',
    } = req.body;

    if (!serial_number || !brand || !model || !dept_id || !type_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing mandatory fields: serial_number, brand, model, dept_id, and type_id are required.',
      });
    }

    // Generate unique device ID
    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const deviceId = `DEV-${year}-${randomSuffix}`;

    // Generate QR code linking directly to the Public QR Verification Portal
    const frontendBase = process.env.FRONTEND_URL || 'http://localhost:3000';
    const qrPayload = `${frontendBase}/verify?device=${encodeURIComponent(deviceId)}`;
    const qrCode = await QRCode.toDataURL(qrPayload, {
      margin: 2,
      color: { dark: '#111827', light: '#FFFFFF' },
    });

    // Insert into devices table
    await db.query(
      `INSERT INTO devices (device_id, serial_number, brand, model, purchase_date, dept_id, type_id, current_status, condition_score, estimated_value, hazardous, qr_code)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        deviceId,
        serial_number,
        brand,
        model,
        purchase_date || null,
        dept_id,
        type_id,
        'REGISTERED',
        condition_score,
        estimated_value,
        hazardous ? 1 : 0,
        qrCode,
      ]
    );

    // Record Collection intake event
    const collectionId = 'COL-' + Date.now().toString().slice(-6);
    await db.query(
      `INSERT INTO collections (collection_id, device_id, collection_date, collected_by, location, initial_condition, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        collectionId,
        deviceId,
        new Date().toISOString().split('T')[0],
        req.user ? req.user.full_name : 'Administration Clerk',
        location,
        initial_condition,
        remarks || 'Initial intake into institutional custody.',
      ]
    );

    // Record lifecycle event
    await lifecycleService.transitionDeviceStatus({
      deviceId,
      toStatus: 'REGISTERED',
      eventType: 'DEVICE_REGISTRATION',
      performedBy: req.user ? req.user.full_name : 'Admin',
      details: `New device registered: ${brand} ${model} (S/N: ${serial_number}) for department ${dept_id}`,
      user: req.user,
    });

    res.status(201).json({
      success: true,
      deviceId,
      message: 'Device successfully registered in EcoLedger.',
      qrCode,
    });
  } catch (err) {
    console.error('[deviceController.registerDevice]', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.getDeviceTypes = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM device_types ORDER BY category ASC');
    res.json({ success: true, deviceTypes: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
