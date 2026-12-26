import React, { useState, useEffect } from 'react';
import { donationAPI, deviceAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/Modal';
import { HeartHandshake, PlusCircle, Building, CheckCircle2 } from 'lucide-react';

export default function DonationManagement({ setActivePage, setSelectedDeviceId }) {
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [eligibleDevices, setEligibleDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form
  const [selectedDevice, setSelectedDevice] = useState('');
  const [recipientOrg, setRecipientOrg] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [handoverBy, setHandoverBy] = useState('');
  const [conditionAtDonation, setConditionAtDonation] = useState('EXCELLENT');
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchDonations();
  }, []);

  const fetchDonations = async () => {
    try {
      setLoading(true);
      const res = await donationAPI.list();
      if (res.data.success) {
        setDonations(res.data.donations);
      }
    } catch (err) {
      console.error('Error fetching donations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = async () => {
    try {
      const devRes = await deviceAPI.list({});
      if (devRes.data.success) {
        // Find devices eligible for donation (repaired or inspected)
        const eligible = devRes.data.devices.filter(
          (d) => d.current_status === 'REPAIRED' || d.current_status === 'INSPECTED' || d.current_status === 'COLLECTED'
        );
        setEligibleDevices(eligible);
        if (eligible.length > 0) setSelectedDevice(eligible[0].device_id);
      }
      setIsModalOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await donationAPI.create({
        device_id: selectedDevice,
        recipient_organization: recipientOrg,
        contact_info: contactInfo,
        handover_by: handoverBy,
        condition_at_donation: conditionAtDonation,
        remarks,
      });

      if (res.data.success) {
        setIsModalOpen(false);
        setRecipientOrg('');
        setContactInfo('');
        setHandoverBy('');
        setRemarks('');
        fetchDonations();
        toast.success('Donation handover recorded');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Donation logging failed');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--navy-900)' }}>
            Community Outreach & Equipment Donations
          </h2>
          <p style={{ fontSize: '0.84rem', color: '#64748B' }}>
            Terminal disposition for usable computing devices reallocated to educational trusts, rural schools, and NGOs.
          </p>
        </div>
        <button
          onClick={handleOpenModal}
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          <PlusCircle size={16} />
          <span>Record New Donation</span>
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Completed Donations ({donations.length})</h3>
        </div>

        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Donation ID</th>
                <th>Device ID</th>
                <th>Equipment</th>
                <th>Recipient Organization</th>
                <th>Contact Info</th>
                <th>Handover Officer</th>
                <th>Date</th>
                <th>Condition</th>
              </tr>
            </thead>
            <tbody>
              {donations.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '30px', color: '#64748B' }}>
                    No donation records found.
                  </td>
                </tr>
              ) : (
                donations.map((don) => (
                  <tr key={don.donation_id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{don.donation_id}</td>
                    <td>
                      <button
                        onClick={() => {
                          setSelectedDeviceId(don.device_id);
                          setActivePage('device-details');
                        }}
                        style={{ background: 'none', border: 'none', color: '#059669', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                      >
                        {don.device_id}
                      </button>
                    </td>
                    <td>{don.brand} {don.model}</td>
                    <td style={{ fontWeight: 600 }}>{don.recipient_organization}</td>
                    <td>{don.contact_info}</td>
                    <td>{don.handover_by}</td>
                    <td>{don.donation_date}</td>
                    <td>
                      <span style={{ background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: '10px', fontSize: '0.74rem', fontWeight: 700 }}>
                        {don.condition_at_donation}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Donation Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Equipment Donation Handover">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Device for Donation *</label>
            <select
              value={selectedDevice}
              onChange={(e) => setSelectedDevice(e.target.value)}
              required
              style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}
            >
              {eligibleDevices.map((d) => (
                <option key={d.device_id} value={d.device_id}>
                  {d.device_id} — {d.brand} {d.model} ({d.dept_name}) [{d.current_status}]
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Recipient Organization / School / Trust *</label>
            <input
              type="text"
              placeholder="e.g. Rural Computer Literacy Trust, Govt High School"
              value={recipientOrg}
              onChange={(e) => setRecipientOrg(e.target.value)}
              required
            />
          </div>

          <div className="grid-cols-2">
            <div className="form-group">
              <label>Authorized Contact Person & Phone *</label>
              <input
                type="text"
                placeholder="e.g. Shri N. Murthy (+91-9448011234)"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Handover Representative *</label>
              <input
                type="text"
                placeholder="e.g. Prof. Srinivas (CSE Head)"
                value={handoverBy}
                onChange={(e) => setHandoverBy(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Remarks & Pre-installed Software</label>
            <textarea
              rows="2"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Pre-loaded with open-source science textbooks and Ubuntu Linux."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Confirm Donation & Close Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
