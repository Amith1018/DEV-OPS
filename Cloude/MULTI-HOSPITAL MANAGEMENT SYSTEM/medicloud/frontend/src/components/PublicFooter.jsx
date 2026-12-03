import React from 'react';
import { Link } from 'react-router-dom';
import { Activity } from 'lucide-react';

export const PublicFooter = () => (
  <footer className="mc-footer">
    <div className="mc-container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24 }}>
      <div style={{ maxWidth: 360 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fff', fontWeight: 800, fontSize: '1.15rem', marginBottom: 8 }}>
          <Activity size={20} color="#00b4d8" /> MediCloud
        </div>
        <p style={{ fontSize: '0.86rem', color: '#94a3b8' }}>
          Multi-Hospital Healthcare Platform for Doctor Appointments and Real-Time Emergency Bed Availability.
        </p>
      </div>
      <div style={{ display: 'flex', gap: 36, fontSize: '0.86rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong style={{ color: '#fff' }}>Care Services</strong>
          <Link to="/hospitals">Find Hospitals</Link>
          <Link to="/patient/book">Book Appointment</Link>
          <Link to="/emergency-network">Emergency Bed Network</Link>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong style={{ color: '#fff' }}>Patient Account</strong>
          <Link to="/login">Sign In</Link>
          <Link to="/register">Create Account</Link>
          <Link to="/forgot-password">Password Recovery</Link>
        </div>
      </div>
    </div>
  </footer>
);
