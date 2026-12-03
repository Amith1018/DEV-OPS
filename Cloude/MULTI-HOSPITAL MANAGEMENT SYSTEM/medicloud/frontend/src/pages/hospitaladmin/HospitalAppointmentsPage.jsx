import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const HospitalAppointmentsPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hospitalAdminService.listAppointments({ page, status: statusFilter || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load hospital appointments.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatus = async (aptId, nextStatus) => {
    try {
      await hospitalAdminService.updateAppointmentStatus(aptId, { status: nextStatus });
      showToast(`Appointment updated to ${nextStatus}.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Hospital Appointments" subtitle="Approve, reject, or monitor appointments at your hospital">
      <div className="mc-card">
        <div className="mc-toolbar">
          <select className="mc-select" style={{ width: 180 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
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
                <tr><th>Code</th><th>Patient</th><th>Doctor</th><th>Date & Time</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.appointment_code}</strong></td>
                    <td>{a.patient_name}<div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.reason || 'General'}</div></td>
                    <td>{a.doctor_name}</td>
                    <td>{a.appointment_date} · {a.appointment_time}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {a.status === 'pending' && (
                          <>
                            <button type="button" className="mc-btn mc-btn-sm mc-btn-success" onClick={() => handleStatus(a.id, 'confirmed')}>Confirm</button>
                            <button type="button" className="mc-btn mc-btn-sm mc-btn-danger" onClick={() => handleStatus(a.id, 'rejected')}>Reject</button>
                          </>
                        )}
                        {a.status === 'confirmed' && (
                          <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={() => handleStatus(a.id, 'cancelled')}>Cancel</button>
                        )}
                      </div>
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
