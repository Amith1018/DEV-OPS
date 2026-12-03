import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  BedDouble,
  Building2,
  CalendarCheck,
  Clock,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Stethoscope,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { NotificationCenter } from '../components/NotificationCenter';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';

const ROLE_NAV_CONFIG = {
  super_admin: {
    label: 'Super Admin',
    items: [
      { to: '/superadmin/dashboard', label: 'Platform Overview', icon: LayoutDashboard },
      { to: '/superadmin/hospitals', label: 'Hospitals', icon: Building2 },
      { to: '/superadmin/admins', label: 'Hospital Admins', icon: UserCog },
      { to: '/superadmin/doctors', label: 'Global Doctors', icon: Stethoscope },
      { to: '/superadmin/patients', label: 'Global Patients', icon: Users },
      { to: '/superadmin/appointments', label: 'Appointments', icon: CalendarCheck },
      { to: '/superadmin/emergencies', label: 'Emergency Network', icon: Ambulance },
      { to: '/superadmin/settings', label: 'Platform Settings', icon: Settings },
      { to: '/superadmin/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
    ],
  },
  hospital_admin: {
    label: 'Hospital Admin',
    items: [
      { to: '/hospital/dashboard', label: 'Hospital Overview', icon: LayoutDashboard },
      { to: '/hospital/profile', label: 'Hospital Profile', icon: Building2 },
      { to: '/hospital/departments', label: 'Departments', icon: FileSpreadsheet },
      { to: '/hospital/doctors', label: 'Doctors', icon: Stethoscope },
      { to: '/hospital/patients', label: 'Patients', icon: Users },
      { to: '/hospital/appointments', label: 'Appointments', icon: CalendarCheck },
      { to: '/hospital/beds', label: 'Bed Management', icon: BedDouble },
      { to: '/hospital/emergencies', label: 'Emergency Desk', icon: Ambulance },
    ],
  },
  doctor: {
    label: 'Doctor Portal',
    items: [
      { to: '/doctor/dashboard', label: 'Doctor Overview', icon: LayoutDashboard },
      { to: '/doctor/appointments', label: 'Appointments', icon: CalendarCheck },
      { to: '/doctor/availability', label: 'Availability & Hours', icon: Clock },
      { to: '/doctor/patients', label: 'Assigned Patients', icon: Users },
      { to: '/doctor/profile', label: 'My Profile', icon: UserCog },
    ],
  },
  patient: {
    label: 'Patient Portal',
    items: [
      { to: '/patient/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/patient/book', label: 'Book Appointment', icon: CalendarCheck },
      { to: '/patient/appointments', label: 'My Appointments', icon: Clock },
      { to: '/patient/hospitals', label: 'Explore Hospitals', icon: Building2 },
      { to: '/patient/emergency', label: 'Emergency Request', icon: Ambulance },
      { to: '/patient/profile', label: 'My Profile', icon: UserCog },
    ],
  },
};

export const DashboardLayout = ({ title, subtitle, children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navConfig = ROLE_NAV_CONFIG[user?.role] || { label: 'Portal', items: [] };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (user?.role === 'patient') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-app)' }}>
        <PublicNavbar />
        <div style={{ background: '#ffffff', borderBottom: '1px solid var(--border-light)' }}>
          <div
            className="mc-container"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              paddingTop: 10,
              paddingBottom: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {navConfig.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `mc-btn mc-btn-sm ${isActive ? 'mc-btn-primary' : 'mc-btn-outline'}`
                    }
                  >
                    <Icon size={14} /> {item.label}
                  </NavLink>
                );
              })}
            </div>
            {subtitle && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{subtitle}</span>}
          </div>
        </div>
        <main className="mc-container" style={{ flex: 1, paddingTop: 24, paddingBottom: 36 }}>
          {children}
        </main>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="mc-shell">
      <aside className={`mc-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="mc-sidebar-brand">
          <Link to="/" className="mc-brand" style={{ color: '#fff', flex: 1 }}>
            <span className="mc-brand-icon">
              <Activity size={18} />
            </span>
            <div>
              <div style={{ fontSize: '1.05rem', lineHeight: 1.1 }}>MediCloud</div>
              <div className="mc-sidebar-role">{navConfig.label}</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', display: sidebarOpen ? 'inline-flex' : 'none' }}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="mc-sidebar-nav">
          {navConfig.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `mc-sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div style={{ padding: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#fff' }}>{user?.full_name}</div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginBottom: 10 }}>{user?.email}</div>
          <button
            type="button"
            onClick={handleLogout}
            className="mc-btn mc-btn-outline mc-btn-sm"
            style={{ width: '100%', background: 'rgba(255,255,255,0.06)', color: '#fff', borderColor: 'rgba(255,255,255,0.16)' }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="mc-main">
        <header className="mc-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="mc-btn mc-btn-outline mc-btn-sm"
              aria-label="Toggle navigation"
            >
              <Menu size={18} />
            </button>
            <div>
              <h1 style={{ fontSize: '1.1rem', fontWeight: 800 }}>{title}</h1>
              {subtitle && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{subtitle}</div>}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link to="/emergency-network" className="mc-btn mc-btn-sm mc-btn-danger">
              <Ambulance size={15} /> Live Emergency Network
            </Link>
            <NotificationCenter />
          </div>
        </header>

        <main className="mc-content">{children}</main>
      </div>
    </div>
  );
};
