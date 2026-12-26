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
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
} from 'lucide-react';

export default function Sidebar({
  activePage,
  setActivePage,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) {
  const { user, hasRole, logout } = useAuth();

  const handleSelect = (id) => {
    setActivePage(id);
    if (setMobileOpen) setMobileOpen(false);
  };

  const navItem = (id, label, Icon, allowedRoles = ['ADMIN', 'TECHNICIAN', 'VIEWER']) => {
    if (!hasRole(...allowedRoles)) return null;

    const isActive = activePage === id;
    return (
      <div
        key={id}
        onClick={() => handleSelect(id)}
        className={`nav-item ${isActive ? 'active' : ''}`}
        title={collapsed ? label : undefined}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') handleSelect(id);
        }}
      >
        <Icon size={18} style={{ flexShrink: 0 }} />
        {!collapsed && <span>{label}</span>}
      </div>
    );
  };

  const initials = user?.full_name
    ? user.full_name
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
        .toUpperCase()
    : 'EL';

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-left">
            <div className="brand-emblem">
              <Recycle size={19} color="#FFFFFF" />
            </div>
            {!collapsed && (
              <div>
                <h1>EcoLedger</h1>
                <p>RVCE · Amoy 80002</p>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
          </button>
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

          <div className="nav-section-title">Custody &amp; Outcomes</div>
          {navItem('transfers', 'Custody Transfers', ArrowRightLeft)}
          {navItem('donations', 'Community Donations', HeartHandshake)}
          {navItem('recyclers', 'Authorized Recyclers', Recycle)}
          {navItem('disposals', 'Disposal & Recycling', Trash2)}

          <div className="nav-section-title">Verification &amp; Insights</div>
          {navItem('certificates', 'Blockchain Certificates', FileCheck2)}
          {navItem('reports', 'Reports & Analytics', BarChart3)}
          {navItem('dbms-explorer', 'DBMS & SQL Explorer', Database)}

          {hasRole('ADMIN') && (
            <>
              <div className="nav-section-title">Governance</div>
              {navItem('users', 'User Accounts', Users, ['ADMIN'])}
              {navItem('departments', 'Departments', Building2, ['ADMIN'])}
            </>
          )}
        </div>

        {user && (
          <div className="sidebar-footer-wrap">
            <div className="sidebar-footer" style={{ justifyContent: collapsed ? 'center' : 'space-between' }}>
              <div className="sidebar-avatar" title={user.full_name}>
                {initials}
              </div>
              {!collapsed && (
                <>
                  <div className="sidebar-user-meta">
                    <div className="sidebar-user-name" title={user.full_name}>
                      {user.full_name}
                    </div>
                    <div className="sidebar-user-role">{user.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    className="sidebar-logout-btn"
                    title="Sign out"
                    aria-label="Sign out"
                  >
                    <LogOut size={14} />
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
