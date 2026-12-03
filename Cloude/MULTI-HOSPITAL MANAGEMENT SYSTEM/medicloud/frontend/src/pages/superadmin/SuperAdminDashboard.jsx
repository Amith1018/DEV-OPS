import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ambulance,
  BedDouble,
  Building2,
  CalendarCheck,
  Stethoscope,
  UserCog,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { StatCard } from '../../components/StatCard';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { formatDateTime } from '../../utils/formatters';

export const SuperAdminDashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [d, a] = await Promise.all([
        superAdminService.getDashboard(),
        superAdminService.getAnalytics(),
      ]);
      setDashboard(d);
      setAnalytics(a);
    } catch {
      setError('Failed to load Super Admin platform analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const kpis = dashboard?.kpis || {};

  return (
    <DashboardLayout
      title="Super Admin Command Center"
      subtitle="Centralized multi-hospital governance, live capacity, and platform analytics"
    >
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner label="Aggregating platform metrics..." />
      ) : (
        <>
          <div className="mc-grid-4" style={{ marginBottom: 18 }}>
            <StatCard
              title="Registered Hospitals"
              value={kpis.total_hospitals}
              subtitle={`Active: ${kpis.active_hospitals} | Pending: ${kpis.pending_hospitals}`}
              icon={Building2}
              color="#0066cc"
              bg="#f0f7ff"
            />
            <StatCard
              title="Hospital Statuses"
              value={`${kpis.suspended_hospitals} Susp / ${kpis.rejected_hospitals} Rej`}
              subtitle="Governance & Compliance"
              icon={Activity}
              color="#d97706"
              bg="#fffbeb"
            />
            <StatCard
              title="Doctors & Admins"
              value={`${kpis.total_doctors} / ${kpis.total_hospital_admins}`}
              subtitle="Doctors / Hospital Admins"
              icon={Stethoscope}
              color="#0284c7"
              bg="#f0f9ff"
            />
            <StatCard
              title="Registered Patients"
              value={kpis.total_patients}
              subtitle="Verified Platform Patients"
              icon={Users}
              color="#059669"
              bg="#ecfdf5"
            />
          </div>

          <div className="mc-grid-4" style={{ marginBottom: 24 }}>
            <StatCard
              title="Total Appointments"
              value={kpis.total_appointments}
              subtitle={`Pending: ${kpis.pending_appointments} | Done: ${kpis.completed_appointments}`}
              icon={CalendarCheck}
              color="#0066cc"
              bg="#f0f7ff"
            />
            <StatCard
              title="Cancelled Appointments"
              value={kpis.cancelled_appointments}
              subtitle={`Confirmed: ${kpis.confirmed_appointments}`}
              icon={UserCog}
              color="#64748b"
              bg="#f1f5f9"
            />
            <StatCard
              title="Active Emergencies"
              value={kpis.active_emergency_requests}
              subtitle="Live Multi-Hospital Coordination"
              icon={Ambulance}
              color="#dc2626"
              bg="#fef2f2"
            />
            <StatCard
              title="Network Bed Capacity"
              value={`${kpis.total_available_beds} Free`}
              subtitle={`Occupied: ${kpis.total_occupied_beds} / Total: ${kpis.total_beds}`}
              icon={BedDouble}
              color="#059669"
              bg="#ecfdf5"
            />
          </div>

          <div className="mc-grid-2" style={{ marginBottom: 20 }}>
            <div className="mc-card">
              <div className="mc-card-header">
                <h3 className="mc-card-title">Monthly Platform Growth & Registrations</h3>
              </div>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.monthly_trends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="patients" stroke="#059669" fill="#d1fae5" name="Patients" />
                    <Area type="monotone" dataKey="appointments" stroke="#0066cc" fill="#dbeafe" name="Appointments" />
                    <Area type="monotone" dataKey="hospitals" stroke="#0284c7" fill="#e0f2fe" name="Hospitals" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mc-card">
              <div className="mc-card-header">
                <h3 className="mc-card-title">Hospital Performance & Bed Comparison</h3>
              </div>
              <div style={{ height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.hospital_performance || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="hospital_name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="appointments" fill="#0066cc" name="Appointments" />
                    <Bar dataKey="available_beds" fill="#059669" name="Free Beds" />
                    <Bar dataKey="emergencies" fill="#dc2626" name="Emergencies" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="mc-grid-2">
            <div className="mc-card">
              <div className="mc-card-header">
                <h3 className="mc-card-title">Appointment & Emergency Status Distribution</h3>
              </div>
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.appointment_status_breakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="status" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0066cc" name="Appointments" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mc-card">
              <div className="mc-card-header">
                <h3 className="mc-card-title">Recent Platform Activities</h3>
              </div>
              {(dashboard?.recent_activities || []).length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No audit activity recorded yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 240, overflowY: 'auto' }}>
                  {dashboard.recent_activities.map((a) => (
                    <div key={a.id} style={{ paddingBottom: 8, borderBottom: '1px solid var(--border-light)', fontSize: '0.84rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>{a.action}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          {formatDateTime(a.created_at)}
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                        Actor: {a.actor_email || a.actor_role} | Target: {a.target_type} #{a.target_id || '—'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};
