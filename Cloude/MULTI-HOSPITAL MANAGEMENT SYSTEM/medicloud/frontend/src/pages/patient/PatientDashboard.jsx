import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ambulance,
  ArrowRight,
  Building2,
  CalendarCheck,
  Clock,
  HeartPulse,
  Plus,
  Stethoscope,
  UserCog,
} from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { patientService } from '../../services/patientService';
import { publicService } from '../../services/publicService';
import { useAuth } from '../../hooks/useAuth';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';

export const PatientDashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, hospRes] = await Promise.all([
        patientService.getDashboard(),
        publicService.listHospitals({ per_page: 4 }),
      ]);
      setData(dashRes);
      setHospitals(hospRes.items || []);
    } catch {
      setError('Failed to load patient dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const kpis = data?.kpis || {};
  const patient = data?.patient;
  const upcoming = data?.upcoming || [];
  const previous = data?.previous || [];
  const nextAppointment = upcoming[0];

  return (
    <DashboardLayout title="Personal Health Hub" subtitle="Manage your appointments, care history, and hospital access">
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="mc-welcome-banner">
            <div>
              <div style={{ fontSize: '0.8rem', color: '#bae6fd', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                MediCloud Patient Portal
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>
                Welcome back, {patient?.full_name || user?.full_name || 'Patient'}
              </h2>
              <div style={{ fontSize: '0.88rem', color: '#e2e8f0', display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {patient?.blood_group && <span><HeartPulse size={14} style={{ verticalAlign: 'middle' }} /> Blood Group: {patient.blood_group}</span>}
                {patient?.primary_hospital_name && <span><Building2 size={14} style={{ verticalAlign: 'middle' }} /> Primary: {patient.primary_hospital_name}</span>}
                <span>Total Visits Recorded: {kpis.total_appointments ?? 0}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link to="/patient/book" className="mc-btn mc-btn-primary">
                <Plus size={16} /> Book Appointment
              </Link>
              <Link to="/patient/emergency" className="mc-btn mc-btn-danger">
                <Ambulance size={16} /> Emergency Request
              </Link>
            </div>
          </div>

          <div className="mc-grid-4" style={{ marginBottom: 20 }}>
            <StatCard title="Upcoming Visits" value={kpis.upcoming_appointments} icon={Clock} color="#0066cc" bg="#f0f7ff" />
            <StatCard title="Completed & Past" value={kpis.previous_appointments} icon={CalendarCheck} color="#059669" bg="#ecfdf5" />
            <StatCard title="Active Hospitals" value={kpis.available_hospitals} icon={Building2} color="#0284c7" bg="#f0f9ff" />
            <StatCard title="Doctors Online" value={kpis.available_doctors} icon={Stethoscope} color="#d97706" bg="#fffbeb" />
          </div>

          <div className="mc-patient-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {nextAppointment && (
                <div
                  className="mc-card"
                  style={{
                    borderLeft: '4px solid var(--primary)',
                    background: 'linear-gradient(90deg, #f0f7ff 0%, #ffffff 45%)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                      Next Scheduled Visit · {nextAppointment.appointment_code}
                    </span>
                    <StatusBadge status={nextAppointment.status} />
                  </div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 4 }}>
                    {nextAppointment.doctor_name} — {nextAppointment.doctor_specialization}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {nextAppointment.hospital_name} · <strong>{nextAppointment.appointment_date}</strong> at{' '}
                    <strong>{nextAppointment.appointment_time}</strong>
                  </div>
                </div>
              )}

              <div className="mc-card">
                <div className="mc-card-header">
                  <h3 className="mc-card-title">Upcoming Appointments</h3>
                  <Link to="/patient/appointments" className="mc-btn mc-btn-outline mc-btn-sm">
                    Manage All <ArrowRight size={14} />
                  </Link>
                </div>
                {upcoming.length === 0 ? (
                  <EmptyState
                    title="No upcoming appointments"
                    description="Book an appointment with a specialist at any active MediCloud hospital."
                    action={
                      <Link to="/patient/book" className="mc-btn mc-btn-primary mc-btn-sm">
                        Book Appointment
                      </Link>
                    }
                  />
                ) : (
                  <div className="mc-table-wrap">
                    <table className="mc-table">
                      <thead>
                        <tr><th>Code</th><th>Hospital</th><th>Doctor</th><th>Schedule</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {upcoming.map((a) => (
                          <tr key={a.id}>
                            <td><strong>{a.appointment_code}</strong></td>
                            <td>{a.hospital_name}</td>
                            <td>{a.doctor_name}</td>
                            <td>{a.appointment_date} · {a.appointment_time}</td>
                            <td><StatusBadge status={a.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {previous.length > 0 && (
                <div className="mc-card">
                  <div className="mc-card-header">
                    <h3 className="mc-card-title">Recent History</h3>
                  </div>
                  <div className="mc-table-wrap">
                    <table className="mc-table">
                      <thead>
                        <tr><th>Code</th><th>Hospital</th><th>Doctor</th><th>Date</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {previous.slice(0, 5).map((a) => (
                          <tr key={a.id}>
                            <td><strong>{a.appointment_code}</strong></td>
                            <td>{a.hospital_name}</td>
                            <td>{a.doctor_name}</td>
                            <td>{a.appointment_date}</td>
                            <td><StatusBadge status={a.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="mc-card">
                <h3 className="mc-card-title" style={{ marginBottom: 12 }}>Quick Actions</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <Link to="/patient/book" className="mc-btn mc-btn-primary" style={{ justifyContent: 'space-between' }}>
                    <span>Book New Consultation</span> <ArrowRight size={15} />
                  </Link>
                  <Link to="/patient/hospitals" className="mc-btn mc-btn-outline" style={{ justifyContent: 'space-between' }}>
                    <span>Browse Hospitals &amp; Doctors</span> <Building2 size={15} />
                  </Link>
                  <Link to="/patient/emergency" className="mc-btn mc-btn-outline" style={{ justifyContent: 'space-between', color: 'var(--danger)', borderColor: 'var(--danger-border)' }}>
                    <span>Coordinate Emergency Care</span> <Ambulance size={15} />
                  </Link>
                  <Link to="/patient/profile" className="mc-btn mc-btn-outline" style={{ justifyContent: 'space-between' }}>
                    <span>Update Health Profile</span> <UserCog size={15} />
                  </Link>
                </div>
              </div>

              <div className="mc-card">
                <div className="mc-card-header">
                  <h3 className="mc-card-title">Active Hospitals</h3>
                  <Link to="/patient/hospitals" style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 700 }}>
                    View all
                  </Link>
                </div>
                {hospitals.length === 0 ? (
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No active hospitals listed yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {hospitals.map((h) => (
                      <div key={h.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-light)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '0.9rem' }}>
                          <span>{h.name}</span>
                          <span style={{ color: '#059669', fontSize: '0.8rem' }}>{h.available_beds ?? 0} Beds</span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {h.city}, {h.state} · {h.doctors_count ?? 0} Doctors
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};
