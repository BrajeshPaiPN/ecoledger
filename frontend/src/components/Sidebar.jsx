import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Cpu,
  PlusCircle,
  ClipboardCheck,
  Sparkles,
  Wrench,
  ArrowRightLeft,
  HeartHandshake,
  Recycle,
  Trash2,
  FileCheck2,
  BarChart3,
  Database,
  Users,
  Building2,
} from 'lucide-react';

export default function Sidebar({ activePage, setActivePage }) {
  const { hasRole } = useAuth();

  const navItem = (id, label, Icon, allowedRoles = ['ADMIN', 'TECHNICIAN', 'VIEWER']) => {
    if (!hasRole(...allowedRoles)) return null;

    const isActive = activePage === id;
    return (
      <div
        key={id}
        onClick={() => setActivePage(id)}
        className={`nav-item ${isActive ? 'active' : ''}`}
      >
        <Icon size={18} />
        <span>{label}</span>
      </div>
    );
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div style={{ background: '#059669', width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Recycle size={22} color="#FFFFFF" />
        </div>
        <div>
          <h1>EcoLedger</h1>
          <p>Smart E-Waste & Disposal System</p>
        </div>
      </div>

      <div className="sidebar-nav">
        <div className="nav-section-title">Overview</div>
        {navItem('dashboard', 'Executive Dashboard', LayoutDashboard)}

        <div className="nav-section-title">Lifecycle Operations</div>
        {navItem('devices', 'Device Registry', Cpu)}
        {navItem('register-device', 'Register Equipment', PlusCircle, ['ADMIN', 'TECHNICIAN'])}
        {navItem('inspection', 'Technical Inspection', ClipboardCheck, ['ADMIN', 'TECHNICIAN'])}
        {navItem('recommendations', 'Disposal Engine', Sparkles)}
        {navItem('repairs', 'Repair & Overhaul', Wrench)}

        <div className="nav-section-title">Custody & Outcomes</div>
        {navItem('transfers', 'Custody Transfers', ArrowRightLeft)}
        {navItem('donations', 'Community Donations', HeartHandshake)}
        {navItem('recyclers', 'Authorized Recyclers', Recycle)}
        {navItem('disposals', 'Disposal & Recycling', Trash2)}

        <div className="nav-section-title">Verification & Insights</div>
        {navItem('certificates', 'Blockchain Certificates', FileCheck2)}
        {navItem('reports', 'Reports & Analytics', BarChart3)}
        {navItem('dbms-explorer', 'DBMS & SQL Explorer', Database)}

        {hasRole('ADMIN') && (
          <>
            <div className="nav-section-title">Governance & Administration</div>
            {navItem('users', 'User Accounts', Users, ['ADMIN'])}
            {navItem('departments', 'Departments', Building2, ['ADMIN'])}
          </>
        )}
      </div>
    </aside>
  );
}
