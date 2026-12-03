import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';

export const GlobalAppointmentsPage = () => {
  const [items, setItems] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [hospitalId, setHospitalId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appts, hospRes] = await Promise.all([
        superAdminService.listAppointments({
          page,
          hospital_id: hospitalId || undefined,
          status: status || undefined,
        }),
        superAdminService.listHospitals({ per_page: 100 }),
      ]);
      setItems(appts.items || []);
      setPagination(appts.pagination);
      setHospitals(hospRes.items || []);
    } catch {
      setError('Failed to load platform appointments.');
    } finally {
      setLoading(false);
    }
  }, [page, hospitalId, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout title="Global Appointment Monitoring" subtitle="Cross-hospital booking trends and appointment statuses">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <select className="mc-select" style={{ width: 220 }} value={hospitalId} onChange={(e) => { setHospitalId(e.target.value); setPage(1); }}>
              <option value="">All Hospitals</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
            <select className="mc-select" style={{ width: 170 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No appointments found" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Code</th><th>Hospital</th><th>Doctor</th><th>Patient</th><th>Date & Time</th><th>Status</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.appointment_code}</strong></td>
                    <td>{a.hospital_name}</td>
                    <td>{a.doctor_name}<div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.doctor_specialization}</div></td>
                    <td>{a.patient_name}</td>
                    <td>{a.appointment_date} · {a.appointment_time}</td>
                    <td><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>
    </DashboardLayout>
  );
};
