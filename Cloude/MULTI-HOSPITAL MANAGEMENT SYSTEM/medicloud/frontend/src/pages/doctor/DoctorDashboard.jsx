import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Stethoscope, Users } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { doctorService } from '../../services/doctorService';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const DoctorDashboard = () => {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorService.getDashboard();
      setData(res);
    } catch {
      setError('Failed to load doctor dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeAvailability = async (status) => {
    try {
      await doctorService.updateAvailability({ availability_status: status });
      showToast(`Availability set to ${status}.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const kpis = data?.kpis || {};
  const doc = data?.doctor;

  return (
    <DashboardLayout title="Doctor Dashboard" subtitle={doc ? `${doc.hospital_name} · ${doc.department_name || doc.specialization}` : ''}>
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          {doc && (
            <div className="mc-card" style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontWeight: 800, fontSize: '1.15rem' }}>{doc.doctor_name}</h2>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {doc.qualification} · {doc.hospital_name}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <StatusBadge status={doc.availability_status} />
                <select
                  className="mc-select"
                  style={{ width: 150 }}
                  value={doc.availability_status}
                  onChange={(e) => changeAvailability(e.target.value)}
                >
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="on_leave">On Leave</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </div>
          )}

          <div className="mc-grid-4">
            <StatCard title="Today's Appointments" value={kpis.todays_appointments} icon={CalendarCheck} color="#0066cc" bg="#f0f7ff" />
            <StatCard title="Pending Requests" value={kpis.pending_appointments} icon={Clock} color="#d97706" bg="#fffbeb" />
            <StatCard title="Completed" value={kpis.completed_appointments} subtitle={`Upcoming: ${kpis.upcoming_appointments}`} icon={CheckCircle2} color="#059669" bg="#ecfdf5" />
            <StatCard title="Assigned Patients" value={kpis.total_patients} icon={Users} color="#0284c7" bg="#f0f9ff" />
          </div>
        </>
      )}
    </DashboardLayout>
  );
};
