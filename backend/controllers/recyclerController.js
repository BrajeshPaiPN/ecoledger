const db = require('../database/dbAdapter');

exports.listRecyclers = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.*,
        (SELECT COUNT(*) FROM disposals WHERE recycler_id = r.recycler_id) as disposal_count
       FROM recyclers r
       ORDER BY r.name ASC`
    );
    res.json({ success: true, count: rows.length, recyclers: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createRecycler = async (req, res) => {
  try {
    const { name, organization, contact_info, license_number, authorized_waste_classes, address } = req.body;
    if (!name || !organization || !contact_info || !license_number) {
      return res.status(400).json({ success: false, error: 'Missing mandatory recycler fields.' });
    }

    const recyclerId = 'REC-' + Date.now().toString().slice(-6);

    await db.query(
      `INSERT INTO recyclers (recycler_id, name, organization, contact_info, license_number, authorized_waste_classes, address, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [recyclerId, name, organization, contact_info, license_number, authorized_waste_classes || 'Class 1, 2', address || '']
    );

    res.status(201).json({ success: true, message: 'Authorized Recycler registered.', recyclerId });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateRecycler = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, organization, contact_info, license_number, authorized_waste_classes, address, is_active } = req.body;

    await db.query(
      `UPDATE recyclers
       SET name = ?, organization = ?, contact_info = ?, license_number = ?, authorized_waste_classes = ?, address = ?, is_active = ?
       WHERE recycler_id = ?`,
      [name, organization, contact_info, license_number, authorized_waste_classes, address, is_active !== undefined ? is_active : 1, id]
    );

    res.json({ success: true, message: 'Recycler details updated.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
