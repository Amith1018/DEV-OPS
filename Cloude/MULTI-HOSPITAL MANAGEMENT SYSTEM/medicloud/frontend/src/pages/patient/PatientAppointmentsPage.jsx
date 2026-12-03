import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { patientService } from '../../services/patientService';
import { StatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const PatientAppointmentsPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await patientService.listAppointments({ page, status: status || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async (id) => {
    const reason = window.prompt('Reason for cancelling appointment:', 'Schedule change');
    if (reason === null) return;
    try {
      await patientService.cancelAppointment(id, reason);
      showToast('Appointment cancelled.', 'info');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="My Appointments" subtitle="Track live status and manage your consultation history">
      <div className="mc-card">
        <div className="mc-toolbar">
          <select className="mc-select" style={{ width: 180 }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
          </select>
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
                <tr><th>Code</th><th>Hospital</th><th>Doctor</th><th>Date & Time</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.appointment_code}</strong></td>
                    <td>{a.hospital_name}</td>
                    <td>{a.doctor_name}<div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.doctor_specialization}</div></td>
                    <td>{a.appointment_date} · {a.appointment_time}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      {['pending', 'confirmed'].includes(a.status) && (
                        <button type="button" className="mc-btn mc-btn-sm mc-btn-danger" onClick={() => handleCancel(a.id)}>
                          Cancel
                        </button>
                      )}
                    </td>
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
