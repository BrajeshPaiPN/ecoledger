import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import CommandPalette from './components/CommandPalette';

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
import PublicVerify from './pages/PublicVerify';
import ReportsAnalytics from './pages/ReportsAnalytics';
import DbmsExplorer from './pages/DbmsExplorer';
import UserManagement from './pages/UserManagement';
import DepartmentManagement from './pages/DepartmentManagement';

const PAGE_META = {
  dashboard: { title: 'Executive Lifecycle Dashboard', section: 'Overview' },
  devices: { title: 'Institutional Equipment Registry', section: 'Lifecycle Operations' },
  'register-device': { title: 'Register Equipment', section: 'Lifecycle Operations' },
  inspection: { title: 'Technical Hardware Inspection', section: 'Lifecycle Operations' },
  recommendations: { title: 'Smart Disposal Recommendation Engine', section: 'Lifecycle Operations' },
  repairs: { title: 'Repair & Refurbishment Management', section: 'Lifecycle Operations' },
  transfers: { title: 'Custody Transfers & Chain of Custody', section: 'Custody & Outcomes' },
  donations: { title: 'Community Outreach Donations', section: 'Custody & Outcomes' },
  recyclers: { title: 'Authorized Recycling Partners', section: 'Custody & Outcomes' },
  disposals: { title: 'Certified Disposal & On-Chain Anchoring', section: 'Custody & Outcomes' },
  certificates: { title: 'Blockchain Certificate Verification', section: 'Verification & Insights' },
  reports: { title: 'Reports & Environmental Compliance', section: 'Verification & Insights' },
  'dbms-explorer': { title: 'DBMS Architecture & Live SQL Explorer', section: 'Verification & Insights' },
  users: { title: 'User Accounts & Role Permissions', section: 'Governance' },
  departments: { title: 'Academic & Administrative Departments', section: 'Governance' },
};

export default function App() {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [isPublicVerify, setIsPublicVerify] = useState(() => window.location.pathname === '/verify');

  useEffect(() => {
    const onPopState = () => {
      setIsPublicVerify(window.location.pathname === '/verify');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openPublicVerify = () => {
    window.history.pushState({}, '', '/verify');
    setIsPublicVerify(true);
  };

  const exitPublicVerify = () => {
    window.history.pushState({}, '', '/');
    setIsPublicVerify(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (isPublicVerify) {
    return <PublicVerify isAuthenticated={Boolean(user)} onExitVerify={exitPublicVerify} />;
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-canvas)', color: 'var(--text-main)', gap: '14px' }}>
        <div className="brand-emblem" style={{ width: '48px', height: '48px', borderRadius: '14px' }}>
          <div className="live-dot pulse" style={{ width: '10px', height: '10px', background: '#FFFFFF' }} />
        </div>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', fontWeight: 500 }}>Initializing EcoLedger Workspace…</p>
      </div>
    );
  }

  if (!user) {
    return <Login onOpenPublicVerify={openPublicVerify} />;
  }

  const meta =
    activePage === 'device-details'
      ? { title: `Device Profile: ${selectedDeviceId || ''}`, section: 'Device Registry' }
      : PAGE_META[activePage] || { title: 'EcoLedger', section: 'Platform' };

  return (
    <div className="app-container">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />
      <div className="main-content">
        <Navbar
          title={meta.title}
          section={meta.section}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
        />
        <main className="page-body">
          <div key={activePage} className="page-transition">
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
          </div>
        </main>
      </div>

      <CommandPalette
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
        setActivePage={setActivePage}
        setSelectedDeviceId={setSelectedDeviceId}
      />
    </div>
  );
}
