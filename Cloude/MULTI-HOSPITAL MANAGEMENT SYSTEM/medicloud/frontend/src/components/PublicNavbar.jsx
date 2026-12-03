import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Activity, CalendarCheck, LayoutDashboard, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ROLE_HOME_PATHS } from '../context/AuthContext';
import { NotificationCenter } from './NotificationCenter';

export const PublicNavbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isPatient = user?.role === 'patient';

  return (
    <header className="mc-navbar">
      <div className="mc-container mc-navbar-inner">
        <Link to="/" className="mc-brand">
          <span className="mc-brand-icon">
            <Activity size={20} />
          </span>
          <span>MediCloud</span>
        </Link>

        <nav className="mc-nav-links">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/hospitals">Hospitals</NavLink>
          {isAuthenticated && isPatient && (
            <>
              <NavLink to="/patient/book">Book Appointment</NavLink>
              <NavLink to="/patient/appointments">My Appointments</NavLink>
            </>
          )}
          <NavLink
            to="/emergency-network"
            style={{ color: '#dc2626', display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <ShieldAlert size={15} /> Emergency Network
          </NavLink>
        </nav>

        <div className="mc-nav-actions">
          {isAuthenticated && user ? (
            <>
              <NotificationCenter />
              <Link
                to={isPatient ? '/patient/dashboard' : ROLE_HOME_PATHS[user.role] || '/'}
                className="mc-btn mc-btn-primary mc-btn-sm"
              >
                {isPatient ? (
                  <>
                    <LayoutDashboard size={15} /> My Dashboard
                  </>
                ) : (
                  <>
                    <CalendarCheck size={15} /> Dashboard
                  </>
                )}
              </Link>
              <button type="button" onClick={handleLogout} className="mc-btn mc-btn-outline mc-btn-sm">
                <LogOut size={15} /> Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="mc-btn mc-btn-outline mc-btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="mc-btn mc-btn-primary mc-btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
