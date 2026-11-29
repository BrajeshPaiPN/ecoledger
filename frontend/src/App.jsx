import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DeviceRegistry from './pages/DeviceRegistry';
import DeviceDetails from './pages/DeviceDetails';
import DeviceRegistration from './pages/DeviceRegistration';
import InspectionForm from './pages/InspectionForm';
import RecommendationDetails from './pages/RecommendationDetails';
import RepairManagement from './pages/RepairManagement';
import CustodyTransfers from './pages/CustodyTransfers';
import DonationManagement from './pages/DonationManagement';
import RecyclerManagement from './pages/RecyclerManagement';
import DisposalManagement from './pages/DisposalManagement';
import CertificateVerification from './pages/CertificateVerification';
import ReportsAnalytics from './pages/ReportsAnalytics';
import DbmsExplorer from './pages/DbmsExplorer';
import UserManagement from './pages/UserManagement';
import DepartmentManagement from './pages/DepartmentManagement';

export default function App() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B192C', color: '#FFFFFF' }}>
        <p>Initializing EcoLedger System...</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const getPageTitle = () => {
    switch (activePage) {
      case 'dashboard': return 'Executive Lifecycle Dashboard';
      case 'devices': return 'Institutional Equipment Registry';
      case 'device-details': return `Device Profile: ${selectedDeviceId || ''}`;
      case 'register-device': return 'Register Equipment';
      case 'inspection': return 'Technical Hardware Inspection';
      case 'recommendations': return 'Smart Disposal Recommendation Engine';
      case 'repairs': return 'Repair & Refurbishment Management';
      case 'transfers': return 'Custody Transfers & Chain of Custody';
      case 'donations': return 'Community Outreach Donations';
      case 'recyclers': return 'Authorized Recycling Partners';
      case 'disposals': return 'Certified Disposal & Blockchain Anchoring';
      case 'certificates': return 'Blockchain Certificate Verification';
      case 'reports': return 'Reports & Environmental Compliance';
      case 'dbms-explorer': return 'DBMS Architecture & Live SQL Explorer';
      case 'users': return 'User Accounts & Role Permissions';
      case 'departments': return 'Academic & Administrative Departments';
      default: return 'EcoLedger';
    }
  };

  return (
    <div className="app-container">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <div className="main-content">
        <Navbar title={getPageTitle()} />
        <main className="page-body">
          {activePage === 'dashboard' && (
            <Dashboard setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'devices' && (
            <DeviceRegistry setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'device-details' && (
            <DeviceDetails
              deviceId={selectedDeviceId}
              setActivePage={setActivePage}
              setSelectedDeviceId={setSelectedDeviceId}
            />
          )}
          {activePage === 'register-device' && (
            <DeviceRegistration setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'inspection' && (
            <InspectionForm
              deviceId={selectedDeviceId}
              setActivePage={setActivePage}
              setSelectedDeviceId={setSelectedDeviceId}
            />
          )}
          {activePage === 'recommendations' && (
            <RecommendationDetails setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'repairs' && (
            <RepairManagement
              deviceId={selectedDeviceId}
              setActivePage={setActivePage}
              setSelectedDeviceId={setSelectedDeviceId}
            />
          )}
          {activePage === 'transfers' && (
            <CustodyTransfers setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'donations' && (
            <DonationManagement setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'recyclers' && <RecyclerManagement />}
          {activePage === 'disposals' && (
            <DisposalManagement setActivePage={setActivePage} setSelectedDeviceId={setSelectedDeviceId} />
          )}
          {activePage === 'certificates' && <CertificateVerification />}
          {activePage === 'reports' && <ReportsAnalytics />}
          {activePage === 'dbms-explorer' && <DbmsExplorer />}
          {activePage === 'users' && <UserManagement />}
          {activePage === 'departments' && <DepartmentManagement />}
        </main>
      </div>
    </div>
  );
}
