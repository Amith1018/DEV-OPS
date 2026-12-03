import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const HospitalEmergencyPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeReq, setActiveReq] = useState(null);
  const [respForm, setRespForm] = useState({ status: 'acknowledged', assigned_doctor_id: '', response_notes: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [emgRes, docRes] = await Promise.all([
        hospitalAdminService.listEmergencies({ page }),
        hospitalAdminService.listDoctors({ per_page: 100 }),
      ]);
      setItems(emgRes.items || []);
      setPagination(emgRes.pagination);
      setDoctors(docRes.items || []);
    } catch {
      setError('Failed to load emergency requests.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const openRespond = (req) => {
    setActiveReq(req);
    setRespForm({
      status: req.status === 'pending' ? 'acknowledged' : req.status,
      assigned_doctor_id: req.assigned_doctor_id || '',
      response_notes: req.response_notes || '',
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await hospitalAdminService.updateEmergencyStatus(activeReq.id, {
        ...respForm,
        assigned_doctor_id: respForm.assigned_doctor_id ? Number(respForm.assigned_doctor_id) : null,
      });
      showToast('Emergency coordination updated.', 'success');
      setActiveReq(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Hospital Emergency Desk" subtitle="Coordinate incoming emergency admissions and assign on-duty doctors">
      <div className="mc-card">
        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No emergency requests for your hospital" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Code</th><th>Patient</th><th>Priority</th><th>Bed Needed</th><th>Assigned Doctor</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.request_code}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{r.requester_phone}</div></td>
                    <td>{r.patient_name}</td>
                    <td><StatusBadge status={r.priority_level} /></td>
                    <td>{r.required_bed_type}</td>
                    <td>{r.assigned_doctor_name || 'Unassigned'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>
                      <button type="button" className="mc-btn mc-btn-sm mc-btn-primary" onClick={() => openRespond(r)}>
                        Coordinate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      <Modal open={Boolean(activeReq)} title={`Coordinate ${activeReq?.request_code || ''}`} onClose={() => setActiveReq(null)}>
        <form onSubmit={handleSave}>
          <div className="mc-form-group">
            <label className="mc-label">Status</label>
            <select className="mc-select" value={respForm.status} onChange={(e) => setRespForm({ ...respForm, status: e.target.value })}>
              <option value="acknowledged">Acknowledged</option>
              <option value="dispatched">Dispatched</option>
              <option value="admitted">Admitted</option>
              <option value="transferred">Transferred</option>
              <option value="resolved">Resolved</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Assign Doctor</label>
            <select className="mc-select" value={respForm.assigned_doctor_id} onChange={(e) => setRespForm({ ...respForm, assigned_doctor_id: e.target.value })}>
              <option value="">Select Doctor...</option>
              {doctors.map((d) => <option key={d.id} value={d.id}>{d.doctor_name} ({d.specialization})</option>)}
            </select>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Response / Admission Notes</label>
            <textarea rows={3} className="mc-textarea" value={respForm.response_notes} onChange={(e) => setRespForm({ ...respForm, response_notes: e.target.value })} />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }}>Update Emergency Case</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
