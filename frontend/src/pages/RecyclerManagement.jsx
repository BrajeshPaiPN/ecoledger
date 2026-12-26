import React, { useState, useEffect } from 'react';
import { recyclerAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { Recycle, PlusCircle, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function RecyclerManagement() {
  const toast = useToast();
  const [recyclers, setRecyclers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [wasteClasses, setWasteClasses] = useState('Class 1 (PCB, Electronics), Class 2 (Batteries)');
  const [address, setAddress] = useState('');

  useEffect(() => {
    fetchRecyclers();
  }, []);

  const fetchRecyclers = async () => {
    try {
      setLoading(true);
      const res = await recyclerAPI.list();
      if (res.data.success) {
        setRecyclers(res.data.recyclers);
      }
    } catch (err) {
      console.error('Error fetching recyclers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await recyclerAPI.create({
        name,
        organization,
        contact_info: contactInfo,
        license_number: licenseNumber,
        authorized_waste_classes: wasteClasses,
        address,
      });
      if (res.data.success) {
        setIsModalOpen(false);
        setName('');
        setOrganization('');
        setContactInfo('');
        setLicenseNumber('');
        setAddress('');
        fetchRecyclers();
        toast.success('Authorized recycler registered');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to add recycler');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Authorized E-Waste Recyclers & Handlers
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Registered regulatory facilities holding valid CPCB and State Pollution Control Board environmental permits.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>Register Authorized Partner</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Registered Recyclers ({recyclers.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Recycler ID</th>
                <th>Facility Name</th>
                <th>Organization</th>
                <th>Regulatory License No.</th>
                <th>Authorized Waste Classes</th>
                <th>Disposals Processed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recyclers.map((r) => (
                <tr key={r.recycler_id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{r.recycler_id}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{r.name}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{r.address}</div>
                  </td>
                  <td>{r.organization}</td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, background: '#F1F5F9', padding: '2px 6px', borderRadius: '4px', fontSize: '0.76rem' }}>
                      {r.license_number}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.8rem', maxWidth: '250px' }}>{r.authorized_waste_classes}</td>
                  <td style={{ fontWeight: 700, color: '#059669' }}>{r.disposal_count || 0}</td>
                  <td>
                    <span style={{ background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: '10px', fontSize: '0.74rem', fontWeight: 700 }}>
                      ACTIVE
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recycler Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Register Authorized Recycling Partner">
        <form onSubmit={handleSubmit}>
          <div className="grid-cols-2">
            <div className="form-group">
              <label>Facility Trading Name *</label>
              <input
                type="text"
                placeholder="e.g. CleanEwaste Management Ltd"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Parent Legal Organization *</label>
              <input
                type="text"
                placeholder="e.g. CleanEwaste Technologies India"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>CPCB / SPCB License Number *</label>
              <input
                type="text"
                placeholder="e.g. KSPCB/REG/EW/2026/088"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Official Contact Info / Phone / Email *</label>
              <input
                type="text"
                placeholder="e.g. +91-80-28394011 / ops@facility.com"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Authorized E-Waste Classes *</label>
            <input
              type="text"
              value={wasteClasses}
              onChange={(e) => setWasteClasses(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Physical Plant / Facility Address</label>
            <textarea
              rows="2"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Plot 42, Peenya Industrial Area Phase II, Bengaluru"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Register Facility
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
