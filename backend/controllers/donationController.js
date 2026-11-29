const db = require('../database/dbAdapter');
const lifecycleService = require('../services/lifecycleService');

exports.listDonations = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT dn.*, d.brand, d.model, d.serial_number, dt.category, dp.dept_name
       FROM donations dn
       JOIN devices d ON dn.device_id = d.device_id
       JOIN device_types dt ON d.type_id = dt.type_id
       JOIN departments dp ON d.dept_id = dp.dept_id
       ORDER BY dn.donation_date DESC`
    );
    res.json({ success: true, count: rows.length, donations: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createDonation = async (req, res) => {
  try {
    const {
      device_id,
      recipient_organization,
      contact_info,
      handover_by,
      donation_date,
      condition_at_donation = 'OPERATIONAL',
      remarks = '',
    } = req.body;

    if (!device_id || !recipient_organization || !contact_info || !handover_by) {
      return res.status(400).json({ success: false, error: 'Missing mandatory donation fields.' });
    }

    const donationId = 'DON-' + Date.now().toString().slice(-6);

    await db.query(
      `INSERT INTO donations (donation_id, device_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        donationId,
        device_id,
        recipient_organization,
        contact_info,
        handover_by,
        donation_date || new Date().toISOString().split('T')[0],
        condition_at_donation,
        remarks,
      ]
    );

    // Transition device status to DONATED (Terminal State)
    await lifecycleService.transitionDeviceStatus({
      deviceId: device_id,
      toStatus: 'DONATED',
      eventType: 'DONATION_HANDOVER',
      performedBy: handover_by,
      details: `Handed over to ${recipient_organization} (${contact_info}) under community outreach initiative.`,
      user: req.user,
    });

    res.status(201).json({
      success: true,
      message: 'Donation recorded and device marked DONATED.',
      donationId,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
