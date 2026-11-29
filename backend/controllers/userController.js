const bcrypt = require('bcryptjs');
const db = require('../database/dbAdapter');

exports.listUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT user_id, username, email, role, full_name, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, users: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { username, email, password, role, full_name } = req.body;
    if (!username || !email || !password || !role || !full_name) {
      return res.status(400).json({ success: false, error: 'Missing required user fields.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = 'USR-' + Date.now().toString().slice(-6);

    await db.query(
      'INSERT INTO users (user_id, username, email, password_hash, role, full_name, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, username, email, passwordHash, role, full_name, 1]
    );

    res.status(201).json({
      success: true,
      user: { user_id: userId, username, email, role, full_name, is_active: 1 },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, full_name, is_active, password } = req.body;

    let query = 'UPDATE users SET full_name = ?, role = ?, is_active = ?';
    let params = [full_name, role, is_active !== undefined ? is_active : 1];

    if (password) {
      const passwordHash = await bcrypt.hash(password, 10);
      query += ', password_hash = ?';
      params.push(passwordHash);
    }

    query += ' WHERE user_id = ?';
    params.push(id);

    await db.query(query, params);
    res.json({ success: true, message: 'User updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user.user_id) {
      return res.status(400).json({ success: false, error: 'Cannot delete your own active session.' });
    }
    await db.query('DELETE FROM users WHERE user_id = ?', [id]);
    res.json({ success: true, message: 'User deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};
