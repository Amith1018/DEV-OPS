import React, { useCallback, useEffect, useState } from 'react';
import { Ambulance, BedDouble, CalendarCheck, Stethoscope, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { StatCard } from '../../components/StatCard';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { StatusBadge } from '../../components/StatusBadge';

export const HospitalAdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hospitalAdminService.getDashboard();
      setData(res);
    } catch {
      setError('Failed to load hospital dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const kpis = data?.kpis || {};
  const chartData = [
    { name: 'Pending', count: kpis.pending_appointments || 0 },
    { name: 'Confirmed', count: kpis.confirmed_appointments || 0 },
    { name: 'Completed', count: kpis.completed_appointments || 0 },
    { name: 'Cancelled', count: kpis.cancelled_appointments || 0 },
  ];

  return (
    <DashboardLayout
      title={data?.hospital ? `${data.hospital.name} — Admin` : 'Hospital Dashboard'}
      subtitle="Scoped operational control for your assigned hospital"
    >
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          {data?.hospital && (
            <div className="mc-card" style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontWeight: 800, fontSize: '1.15rem' }}>{data.hospital.name} ({data.hospital.code})</h2>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{data.hospital.city}, {data.hospital.state}</div>
              </div>
              <StatusBadge status={data.hospital.status} />
            </div>
          )}

          <div className="mc-grid-4" style={{ marginBottom: 20 }}>
            <StatCard title="Doctors" value={kpis.total_doctors} subtitle={`Departments: ${kpis.total_departments}`} icon={Stethoscope} color="#0066cc" bg="#f0f7ff" />
            <StatCard title="Patients" value={kpis.total_patients} subtitle="Associated Patients" icon={Users} color="#059669" bg="#ecfdf5" />
            <StatCard title="Appointments" value={kpis.total_appointments} subtitle={`Pending: ${kpis.pending_appointments} | Done: ${kpis.completed_appointments}`} icon={CalendarCheck} color="#0284c7" bg="#f0f9ff" />
            <StatCard title="Beds & Emergencies" value={`${kpis.available_beds} Free`} subtitle={`Occupied: ${kpis.occupied_beds} | Active ER: ${kpis.active_emergency_requests}`} icon={BedDouble} color="#dc2626" bg="#fef2f2" />
          </div>

          <div className="mc-card">
            <h3 className="mc-card-title" style={{ marginBottom: 14 }}>Hospital Appointment Breakdown</h3>
            <div style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0066cc" name="Appointments" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};
