import React, { useState, useEffect } from 'react';
import { userAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { Users, PlusCircle, Shield, Wrench, Eye, Trash2 } from 'lucide-react';

export default function UserManagement() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('TECHNICIAN');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await userAPI.list();
      if (res.data.success) {
        setUsers(res.data.users);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await userAPI.create({
        username,
        email,
        password,
        full_name: fullName,
        role,
      });
      if (res.data.success) {
        setIsModalOpen(false);
        setUsername('');
        setEmail('');
        setPassword('');
        setFullName('');
        fetchUsers();
        toast.success('System user created');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to create user');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user account?')) return;
    try {
      await userAPI.delete(id);
      fetchUsers();
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to delete user');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            User Accounts & Role-Based Access Control (RBAC)
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            System administration for Admins, Technicians, and Department Viewers.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>Add System User</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Registered System Accounts ({users.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>User ID</th>
                <th>Full Name</th>
                <th>Username</th>
                <th>Email Address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{u.user_id}</td>
                  <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{u.username}</td>
                  <td>{u.email}</td>
                  <td>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '10px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        background: u.role === 'ADMIN' ? '#FEE2E2' : u.role === 'TECHNICIAN' ? '#DBEAFE' : '#F1F5F9',
                        color: u.role === 'ADMIN' ? '#B91C1C' : u.role === 'TECHNICIAN' ? '#1D4ED8' : '#475569',
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span style={{ color: u.is_active ? '#059669' : '#DC2626', fontWeight: 700, fontSize: '0.78rem' }}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <button
                      onClick={() => handleDelete(u.user_id)}
                      className="btn btn-secondary btn-sm"
                      style={{ color: '#DC2626' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create System User Account">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Dr. K. V. Suresh"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Username *</label>
              <input
                type="text"
                placeholder="e.g. suresh_ece"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Institutional Email *</label>
              <input
                type="email"
                placeholder="e.g. suresh@rvce.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Password *</label>
              <input
                type="password"
                placeholder="Min 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Role Assignment *</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} required>
                <option value="ADMIN">ADMIN (Full management & certification)</option>
                <option value="TECHNICIAN">TECHNICIAN (Inspections & repairs)</option>
                <option value="VIEWER">VIEWER (Auditor & department read-only)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Create User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
