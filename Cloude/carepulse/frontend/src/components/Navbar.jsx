import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HeartPulse, 
  Calendar, 
  User as UserIcon, 
  UserPlus, 
  LogOut, 
  Menu, 
  X,
  PhoneCall,
  Mail,
  MapPin,
  Facebook,
  Twitter,
  Instagram,
  Linkedin
} from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthRoute = ['/login', '/register', '/forgot-password', '/reset-password', '/admin/login'].includes(location.pathname);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* 1. TOP INFORMATION BAR (Omitted on auth routes to maintain single-screen viewport fit) */}
      {!isAuthRoute && (
        <div style={{
          background: '#0b1528',
          color: '#cbd5e1',
          fontSize: '0.78rem',
          padding: '7px 0',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          position: 'relative',
          zIndex: 101
        }}>
          <div className="container" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            {/* Location & Contacts */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={13} color="#38bdf8" />
                <span>Metro Health Avenue, Medical District</span>
              </div>
              <a 
                href="tel:+918002477890" 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  color: '#38bdf8', 
                  fontWeight: 600, 
                  textDecoration: 'none' 
                }}
              >
                <PhoneCall size={13} color="#38bdf8" />
                <span>Emergency: +91 (800) 247-7890</span>
              </a>
              <a 
                href="mailto:contact@carepulsehospital.com" 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  color: '#cbd5e1', 
                  textDecoration: 'none' 
                }}
                className="top-bar-email"
              >
                <Mail size={13} color="#94a3b8" />
                <span>contact@carepulsehospital.com</span>
              </a>
            </div>

            {/* Social Media & Help Hours */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ color: '#94a3b8', fontSize: '0.72rem' }}>OPD: Mon–Sat 8AM–8PM</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: '6px' }}>
                <a href="#social" aria-label="Facebook" style={{ color: '#94a3b8', transition: 'color 0.2s ease' }} className="top-social-icon">
                  <Facebook size={13} />
                </a>
                <a href="#social" aria-label="Twitter" style={{ color: '#94a3b8', transition: 'color 0.2s ease' }} className="top-social-icon">
                  <Twitter size={13} />
                </a>
                <a href="#social" aria-label="Instagram" style={{ color: '#94a3b8', transition: 'color 0.2s ease' }} className="top-social-icon">
                  <Instagram size={13} />
                </a>
                <a href="#social" aria-label="LinkedIn" style={{ color: '#94a3b8', transition: 'color 0.2s ease' }} className="top-social-icon">
                  <Linkedin size={13} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. MAIN NAVIGATION BAR */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-light)',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '62px' }}>
          {/* Hospital Branding Logo */}
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }} onClick={() => setMobileMenuOpen(false)}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              border: '2px solid #0077e6',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#0077e6',
              boxShadow: '0 4px 12px rgba(0, 119, 230, 0.15)'
            }}>
              <HeartPulse size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1528', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                Care<span style={{ color: '#0077e6' }}>Pulse</span>
              </div>
              <div style={{ fontSize: '0.62rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Super Speciality Hospital
              </div>
            </div>
          </Link>

          {/* Public Desktop Navigation Links (Strictly No Admin Link) */}
          <nav style={{ display: 'flex', alignItems: 'center' }}>
            <ul style={{ display: 'flex', alignItems: 'center', gap: '24px', listStyle: 'none', margin: 0, padding: 0 }} className="desktop-nav-links">
              <li>
                <Link to="/" style={{ fontSize: '0.92rem', fontWeight: '600', color: isActive('/') ? '#0077e6' : 'var(--text-secondary)', textDecoration: 'none', transition: 'var(--transition)' }}>
                  Home
                </Link>
              </li>
              <li>
                <a href="/#about" style={{ fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-secondary)', textDecoration: 'none', transition: 'var(--transition)' }}>
                  About
                </a>
              </li>
              <li>
                <a href="/#departments" style={{ fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-secondary)', textDecoration: 'none', transition: 'var(--transition)' }}>
                  Departments
                </a>
              </li>
              <li>
                <a href="/#doctors" style={{ fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-secondary)', textDecoration: 'none', transition: 'var(--transition)' }}>
                  Doctors
                </a>
              </li>
              <li>
                <a href="/#services" style={{ fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-secondary)', textDecoration: 'none', transition: 'var(--transition)' }}>
                  Services
                </a>
              </li>
              <li>
                <a href="/#contact" style={{ fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-secondary)', textDecoration: 'none', transition: 'var(--transition)' }}>
                  Contact
                </a>
              </li>

              {/* Authenticated User Links */}
              {isAuthenticated && user?.role === 'user' && (
                <li>
                  <Link to="/dashboard" style={{ fontSize: '0.92rem', fontWeight: '600', color: isActive('/dashboard') ? '#0077e6' : 'var(--text-secondary)', textDecoration: 'none' }}>
                    My Dashboard
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          {/* Action Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {user?.role === 'user' && (
                  <Link to="/book" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 20px',
                    borderRadius: '9999px',
                    background: '#0b2545',
                    color: '#ffffff',
                    fontSize: '0.86rem',
                    fontWeight: '600',
                    boxShadow: '0 4px 12px rgba(11, 37, 69, 0.25)',
                    textDecoration: 'none'
                  }}>
                    <Calendar size={14} /> Book Appointment
                  </Link>
                )}

                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--bg-subtle)',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.84rem',
                  fontWeight: '600',
                  color: 'var(--dark-navy)'
                }}>
                  <UserIcon size={15} color="#0077e6" />
                  <span style={{ maxWidth: '110px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.full_name?.split(' ')[0] || 'User'}
                  </span>
                </div>

                <button 
                  onClick={handleLogout} 
                  className="btn btn-secondary btn-sm"
                  title="Logout"
                  style={{ borderRadius: '9999px', padding: '6px 12px', fontSize: '0.82rem' }}
                >
                  <LogOut size={14} /> Logout
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link 
                  to="/login" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 16px',
                    borderRadius: '9999px',
                    border: location.pathname === '/login' ? '1.5px solid #0077e6' : '1.5px solid #cbd5e1',
                    background: location.pathname === '/login' ? '#0077e6' : '#ffffff',
                    color: location.pathname === '/login' ? '#ffffff' : '#0f172a',
                    fontSize: '0.86rem',
                    fontWeight: '600',
                    boxShadow: location.pathname === '/login' ? '0 4px 12px rgba(0, 119, 230, 0.25)' : 'none',
                    transition: 'all 0.2s ease',
                    textDecoration: 'none'
                  }}
                >
                  <UserIcon size={14} /> Login
                </Link>
                <Link 
                  to="/register" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 18px',
                    borderRadius: '9999px',
                    border: location.pathname === '/login' ? '1.5px solid #cbd5e1' : '1.5px solid #0077e6',
                    background: location.pathname === '/login' ? '#ffffff' : '#0077e6',
                    color: location.pathname === '/login' ? '#0f172a' : '#ffffff',
                    fontSize: '0.86rem',
                    fontWeight: '600',
                    boxShadow: location.pathname === '/login' ? 'none' : '0 4px 12px rgba(0, 119, 230, 0.25)',
                    transition: 'all 0.2s ease',
                    textDecoration: 'none'
                  }}
                >
                  <UserPlus size={14} /> Register
                </Link>
                <Link 
                  to="/book" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '7px 18px',
                    borderRadius: '9999px',
                    border: '1.5px solid #0b2545',
                    background: '#0b2545',
                    color: '#ffffff',
                    fontSize: '0.86rem',
                    fontWeight: '600',
                    boxShadow: '0 4px 12px rgba(11, 37, 69, 0.25)',
                    transition: 'all 0.2s ease',
                    textDecoration: 'none'
                  }}
                >
                  <Calendar size={14} /> Book Appointment
                </Link>
              </div>
            )}

            {/* Mobile hamburger button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', padding: '6px', color: 'var(--dark-navy)' }}
              className="mobile-toggle"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer (No admin links) */}
        {mobileMenuOpen && (
          <div style={{
            background: '#ffffff',
            borderBottom: '1px solid var(--border-light)',
            padding: '20px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            boxShadow: 'var(--shadow-lg)'
          }}>
            <Link to="/" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', textDecoration: 'none', color: '#0f172a' }}>Home</Link>
            <a href="/#about" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', textDecoration: 'none', color: '#0f172a' }}>About</a>
            <a href="/#departments" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', textDecoration: 'none', color: '#0f172a' }}>Departments</a>
            <a href="/#doctors" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', textDecoration: 'none', color: '#0f172a' }}>Doctors</a>
            <a href="/#services" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', textDecoration: 'none', color: '#0f172a' }}>Services</a>
            <a href="/#contact" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', textDecoration: 'none', color: '#0f172a' }}>Contact</a>

            {isAuthenticated ? (
              <>
                {user?.role === 'user' && (
                  <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} style={{ fontWeight: '600', padding: '8px 0', color: 'var(--primary)', textDecoration: 'none' }}>
                    My Dashboard
                  </Link>
                )}
                <Link to="/book" onClick={() => setMobileMenuOpen(false)} className="btn btn-primary" style={{ marginTop: '8px' }}>
                  <Calendar size={16} /> Book Appointment
                </Link>
                <button onClick={handleLogout} className="btn btn-secondary">Logout</button>
              </>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn btn-secondary">Login</Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn btn-outline-primary">Register Patient Account</Link>
                <Link to="/book" onClick={() => setMobileMenuOpen(false)} className="btn btn-primary">Book Appointment</Link>
              </div>
            )}
          </div>
        )}

        <style>{`
          .top-social-icon:hover { color: #38bdf8 !important; }
          @media (max-width: 990px) {
            .desktop-nav-links { display: none !important; }
            .mobile-toggle { display: block !important; }
            .top-bar-email { display: none !important; }
          }
        `}</style>
      </header>
    </>
  );
};

export default Navbar;
