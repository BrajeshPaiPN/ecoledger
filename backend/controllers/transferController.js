const db = require('../database/dbAdapter');
const lifecycleService = require('../services/lifecycleService');

exports.listTransfers = async (req, res) => {
  try {
    const { deviceId } = req.query;
    let query = `
      SELECT t.*, d.brand, d.model, d.serial_number, dp.dept_name
      FROM transfers t
      JOIN devices d ON t.device_id = d.device_id
      JOIN departments dp ON d.dept_id = dp.dept_id
    `;
    const params = [];
    if (deviceId) {
      query += ' WHERE t.device_id = ?';
      params.push(deviceId);
    }
    query += ' ORDER BY t.transfer_date DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, transfers: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createTransfer = async (req, res) => {
  try {
    const { device_id, from_location, to_location, handled_by, transfer_date, reason } = req.body;
    if (!device_id || !from_location || !to_location || !handled_by) {
      return res.status(400).json({ success: false, error: 'Missing mandatory transfer parameters.' });
    }

    const transferId = 'TRF-' + Date.now().toString().slice(-6);

    await db.query(
      `INSERT INTO transfers (transfer_id, device_id, from_location, to_location, handled_by, transfer_date, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        transferId,
        device_id,
        from_location,
        to_location,
        handled_by,
        transfer_date || new Date().toISOString().split('T')[0],
        reason || 'Custody reallocation',
      ]
    );

    // Record lifecycle event
    await lifecycleService.transitionDeviceStatus({
      deviceId: device_id,
      toStatus: (await db.query('SELECT current_status FROM devices WHERE device_id = ?', [device_id]))[0][0].current_status,
      eventType: 'CUSTODY_TRANSFER',
      performedBy: handled_by,
      details: `Physical transfer from '${from_location}' to '${to_location}'. Reason: ${reason || 'Relocation'}`,
      user: req.user,
    });

    res.status(201).json({ success: true, message: 'Transfer recorded successfully.', transferId });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
