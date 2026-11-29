const db = require('../database/dbAdapter');

exports.listDepartments = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT d.*, 
        (SELECT COUNT(*) FROM devices WHERE dept_id = d.dept_id) AS device_count
       FROM departments d 
       ORDER BY d.dept_name ASC`
    );
    res.json({ success: true, departments: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createDepartment = async (req, res) => {
  try {
    const { dept_name, building, contact_person, contact_email } = req.body;
    if (!dept_name || !building || !contact_person || !contact_email) {
      return res.status(400).json({ success: false, error: 'All department fields are required.' });
    }

    const deptId = 'DEPT-' + dept_name.replace(/[^A-Za-z0-9]/g, '').substring(0, 4).toUpperCase() + '-' + Date.now().toString().slice(-4);

    await db.query(
      'INSERT INTO departments (dept_id, dept_name, building, contact_person, contact_email) VALUES (?, ?, ?, ?, ?)',
      [deptId, dept_name, building, contact_person, contact_email]
    );

    res.status(201).json({
      success: true,
      department: { dept_id: deptId, dept_name, building, contact_person, contact_email },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { dept_name, building, contact_person, contact_email } = req.body;

    await db.query(
      'UPDATE departments SET dept_name = ?, building = ?, contact_person = ?, contact_email = ? WHERE dept_id = ?',
      [dept_name, building, contact_person, contact_email, id]
    );

    res.json({ success: true, message: 'Department updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const [devs] = await db.query('SELECT COUNT(*) as count FROM devices WHERE dept_id = ?', [id]);
    if (devs && devs[0] && devs[0].count > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete department. There are ${devs[0].count} devices associated with it.`,
      });
    }

    await db.query('DELETE FROM departments WHERE dept_id = ?', [id]);
    res.json({ success: true, message: 'Department removed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
