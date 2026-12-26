import React, { useState, useEffect } from 'react';
import { departmentAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { Building2, PlusCircle, Trash2, Cpu } from 'lucide-react';

export default function DepartmentManagement() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [deptName, setDeptName] = useState('');
  const [building, setBuilding] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const res = await departmentAPI.list();
      if (res.data.success) {
        setDepartments(res.data.departments);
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
      const res = await departmentAPI.create({
        dept_name: deptName,
        building,
        contact_person: contactPerson,
        contact_email: contactEmail,
      });
      if (res.data.success) {
        setIsModalOpen(false);
        setDeptName('');
        setBuilding('');
        setContactPerson('');
        setContactEmail('');
        fetchDepartments();
        toast.success('Department added');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to create department');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this department?')) return;
    try {
      await departmentAPI.delete(id);
      fetchDepartments();
      toast.success('Department deleted');
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to delete department');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Department Inventory & Custodianship
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Institutional divisions, campus buildings, and designated department e-waste coordinators.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>Add Department</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Registered Departments ({departments.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Dept ID</th>
                <th>Department Name</th>
                <th>Campus Location</th>
                <th>Contact Coordinator</th>
                <th>Contact Email</th>
                <th>Active Devices</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.dept_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{d.dept_id}</td>
                  <td style={{ fontWeight: 700 }}>{d.dept_name}</td>
                  <td>{d.building}</td>
                  <td>{d.contact_person}</td>
                  <td>{d.contact_email}</td>
                  <td>
                    <span style={{ fontWeight: 700, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Cpu size={14} />
                      <span>{d.device_count || 0}</span>
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => handleDelete(d.dept_id)}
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

      {/* Department Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Register Academic / Institutional Department">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Department Name *</label>
            <input
              type="text"
              placeholder="e.g. Department of Aerospace Engineering"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Campus Building & Floor *</label>
            <input
              type="text"
              placeholder="e.g. Aerospace Block, 2nd Floor"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              required
            />
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Designated Contact Person *</label>
              <input
                type="text"
                placeholder="e.g. Dr. Ravindra Kumar"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Official Institutional Email *</label>
              <input
                type="email"
                placeholder="e.g. hod.aero@rvce.edu.in"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Register Department
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
