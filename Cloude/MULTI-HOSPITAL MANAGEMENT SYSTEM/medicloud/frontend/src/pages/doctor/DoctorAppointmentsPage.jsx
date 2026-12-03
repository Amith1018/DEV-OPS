import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { doctorService } from '../../services/doctorService';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const DoctorAppointmentsPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorService.listAppointments({ page, status: statusFilter || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load doctor appointments.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleTransition = async (aptId, nextStatus, clinicalNotes) => {
    try {
      await doctorService.updateAppointmentStatus(aptId, {
        status: nextStatus,
        clinical_notes: clinicalNotes,
      });
      showToast(`Appointment updated to ${nextStatus}.`, 'success');
      setSelected(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="My Appointments" subtitle="Review appointment requests, confirm schedules, and record clinical notes">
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
                <tr><th>Code</th><th>Patient</th><th>Date & Time</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.appointment_code}</strong></td>
                    <td>{a.patient_name}<div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.patient_mobile}</div></td>
                    <td>{a.appointment_date} · {a.appointment_time}</td>
                    <td>{a.reason || '—'}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {a.status === 'pending' && (
                          <>
                            <button type="button" className="mc-btn mc-btn-sm mc-btn-success" onClick={() => handleTransition(a.id, 'confirmed')}>Approve</button>
                            <button type="button" className="mc-btn mc-btn-sm mc-btn-danger" onClick={() => handleTransition(a.id, 'rejected')}>Reject</button>
                          </>
                        )}
                        {a.status === 'confirmed' && (
                          <button
                            type="button"
                            className="mc-btn mc-btn-sm mc-btn-primary"
                            onClick={() => {
                              setSelected(a);
                              setNotes(a.clinical_notes || '');
                            }}
                          >
                            Complete & Notes
                          </button>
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

      <Modal open={Boolean(selected)} title={`Complete Appointment ${selected?.appointment_code || ''}`} onClose={() => setSelected(null)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTransition(selected.id, 'completed', notes);
          }}
        >
          <div className="mc-form-group">
            <label className="mc-label">Authorized Clinical Notes</label>
            <textarea rows={4} className="mc-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Consultation observations and follow-up instructions..." />
          </div>
          <button type="submit" className="mc-btn mc-btn-success" style={{ width: '100%' }}>
            Mark Completed & Save Notes
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
