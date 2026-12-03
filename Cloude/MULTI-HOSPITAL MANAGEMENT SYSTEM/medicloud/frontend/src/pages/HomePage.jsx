import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  ArrowRight,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  LayoutDashboard,
  MapPin,
  Search,
  Stethoscope,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { publicService } from '../services/publicService';
import { emergencyService } from '../services/emergencyService';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

export const HomePage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [hospitals, setHospitals] = useState([]);
  const [networkStats, setNetworkStats] = useState({ hospitals: 0, freeBeds: 0, icuFree: 0, doctors: 0 });
  const [announcement, setAnnouncement] = useState('');
  const [quickSearch, setQuickSearch] = useState('');

  useEffect(() => {
    publicService
      .listHospitals({ per_page: 6 })
      .then((res) => setHospitals(res.items || []))
      .catch(() => {});

    emergencyService
      .getNetworkHospitals()
      .then((res) => {
        const items = res.items || [];
        setNetworkStats({
          hospitals: items.length,
          freeBeds: items.reduce((s, h) => s + (h.available_beds || 0), 0),
          icuFree: items.reduce((s, h) => s + (h.icu_available || 0), 0),
          doctors: items.reduce((s, h) => s + (h.available_doctors || 0), 0),
        });
      })
      .catch(() => {});

    publicService
      .getAnnouncement()
      .then((res) => setAnnouncement(res.announcement || ''))
      .catch(() => {});
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickSearch.trim();
    navigate(q ? `/hospitals?search=${encodeURIComponent(q)}` : '/hospitals');
  };

  const isPatient = isAuthenticated && user?.role === 'patient';

  return (
    <PublicLayout>
      {announcement && (
        <div
          style={{
            background: '#003870',
            color: '#e0effe',
            textAlign: 'center',
            padding: '8px 16px',
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          {announcement}
        </div>
      )}

      {isPatient && (
        <div style={{ background: '#f0f7ff', borderBottom: '1px solid #bae0fd', padding: '12px 0' }}>
          <div
            className="mc-container"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}
          >
            <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#003870' }}>
              Welcome back, {user.full_name} — Ready to manage your care?
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link to="/patient/book" className="mc-btn mc-btn-primary mc-btn-sm">
                <CalendarCheck size={14} /> Book Appointment
              </Link>
              <Link to="/patient/appointments" className="mc-btn mc-btn-outline mc-btn-sm">
                My Appointments
              </Link>
              <Link to="/patient/dashboard" className="mc-btn mc-btn-outline mc-btn-sm">
                <LayoutDashboard size={14} /> Personal Health Hub
              </Link>
            </div>
          </div>
        </div>
      )}

      <section className="mc-hero-modern">
        <div
          className="mc-container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 36,
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: '9999px',
                background: 'rgba(56, 189, 248, 0.18)',
                color: '#7dd3fc',
                fontSize: '0.82rem',
                fontWeight: 700,
                marginBottom: 16,
              }}
            >
              <Activity size={15} /> MediCloud Multi-Hospital Healthcare Network
            </div>

            <h1 style={{ fontSize: '2.75rem', fontWeight: 800, lineHeight: 1.12, marginBottom: 16 }}>
              Smarter Multi-Hospital Care, Appointments &amp; Live Emergency Beds
            </h1>
            <p style={{ fontSize: '1.05rem', color: '#cbd5e1', marginBottom: 24, maxWidth: 560 }}>
              Discover verified hospitals, compare real-time ICU and ward availability, and book specialist appointments in seconds.
            </p>

            <form
              onSubmit={handleQuickSearch}
              style={{
                display: 'flex',
                gap: 8,
                background: '#ffffff',
                padding: 6,
                borderRadius: 12,
                maxWidth: 520,
                marginBottom: 22,
                boxShadow: '0 12px 28px rgba(7,18,36,0.28)',
              }}
            >
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={17} className="mc-search-icon" />
                <input
                  className="mc-input"
                  style={{ border: 'none', boxShadow: 'none', paddingLeft: 36 }}
                  placeholder="Search hospital name, city, or state..."
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                />
              </div>
              <button type="submit" className="mc-btn mc-btn-primary">
                Find Hospitals
              </button>
            </form>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to={isPatient ? '/patient/book' : '/register'} className="mc-btn mc-btn-primary">
                Book Appointment <ArrowRight size={17} />
              </Link>
              <Link to="/emergency-network" className="mc-btn mc-btn-danger">
                <Ambulance size={17} /> Live Emergency Beds
              </Link>
            </div>
          </div>

          <div className="mc-pulse-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Live Network Pulse
                </div>
                <h2 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Real-Time Hospital Capacity</h2>
              </div>
              <span className="mc-badge mc-badge-success">Live</span>
            </div>

            <div className="mc-grid-2" style={{ gap: 12, marginBottom: 16 }}>
              <div style={{ background: '#f0f7ff', padding: 14, borderRadius: 12 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Active Hospitals</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: 'var(--primary)' }}>{networkStats.hospitals}</div>
              </div>
              <div style={{ background: '#ecfdf5', padding: 14, borderRadius: 12 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Free Beds</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#059669' }}>{networkStats.freeBeds}</div>
              </div>
              <div style={{ background: '#fef2f2', padding: 14, borderRadius: 12 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Free ICU Beds</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#dc2626' }}>{networkStats.icuFree}</div>
              </div>
              <div style={{ background: '#f0f9ff', padding: 14, borderRadius: 12 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Doctors Available</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0284c7' }}>{networkStats.doctors}</div>
              </div>
            </div>

            <Link to="/emergency-network" className="mc-btn mc-btn-outline" style={{ width: '100%' }}>
              Compare Hospital Beds &amp; Coordinate Emergency <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section style={{ padding: '52px 0 24px' }}>
        <div className="mc-container">
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <h2 style={{ fontSize: '1.65rem', fontWeight: 800 }}>How MediCloud Works</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem' }}>
              Seamless multi-hospital booking and clinical coordination in three steps.
            </p>
          </div>

          <div className="mc-grid-3">
            {[
              {
                step: '01',
                icon: Building2,
                title: 'Choose Verified Hospital',
                desc: 'Browse active hospitals, clinical departments, and live bed availability.',
              },
              {
                step: '02',
                icon: CalendarCheck,
                title: 'Pick Doctor & Open Slot',
                desc: 'Select a specialist and real-time slot with automatic double-booking prevention.',
              },
              {
                step: '03',
                icon: CheckCircle2,
                title: 'Track Care & Alerts',
                desc: 'Receive email confirmations, status updates, and manage visits from your portal.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="mc-card" style={{ position: 'relative' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span className="mc-stat-icon" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}>
                      <Icon size={20} />
                    </span>
                    <span style={{ fontWeight: 800, fontSize: '1.25rem', color: '#cbd5e1' }}>{item.step}</span>
                  </div>
                  <h3 style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: 6 }}>{item.title}</h3>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section style={{ padding: '36px 0 56px' }}>
        <div className="mc-container">
          <div className="mc-card-header" style={{ marginBottom: 22 }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Available Hospitals</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Verified hospitals ready for appointments and emergency care.
              </p>
            </div>
            <Link to="/hospitals" className="mc-btn mc-btn-outline mc-btn-sm">
              View All Hospitals <ArrowRight size={15} />
            </Link>
          </div>

          {hospitals.length === 0 ? (
            <div className="mc-card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              No active hospitals available right now.
            </div>
          ) : (
            <div className="mc-grid-3">
              {hospitals.map((h) => {
                const totalBeds = h.total_beds || 0;
                const freeBeds = h.available_beds || 0;
                const pct = totalBeds > 0 ? Math.min(100, Math.round((freeBeds / totalBeds) * 100)) : 0;
                return (
                  <div key={h.id} className="mc-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '0.04em' }}>
                          {h.code}
                        </span>
                        <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{h.name}</h3>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={13} /> {h.city}, {h.state}
                        </div>
                      </div>
                      <StatusBadge status={h.status} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      <span><Stethoscope size={14} style={{ verticalAlign: 'middle' }} /> {h.doctors_count ?? 0} Doctors</span>
                      <span><BedDouble size={14} style={{ verticalAlign: 'middle' }} /> {freeBeds} / {totalBeds} Beds Free</span>
                    </div>

                    <div className="mc-progress-track">
                      <div className="mc-progress-fill" style={{ width: `${pct}%` }} />
                    </div>

                    <Link to="/patient/book" className="mc-btn mc-btn-primary mc-btn-sm" style={{ width: '100%', marginTop: 'auto' }}>
                      <CalendarCheck size={15} /> Book Appointment
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
