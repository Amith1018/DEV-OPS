import React, { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const HospitalDepartmentsPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', floor_or_wing: '', description: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hospitalAdminService.listDepartments();
      setItems(res.items || []);
    } catch {
      setError('Failed to load departments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await hospitalAdminService.createDepartment(form);
      showToast('Department added.', 'success');
      setModalOpen(false);
      setForm({ name: '', code: '', floor_or_wing: '', description: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Departments" subtitle="Organize clinical departments within your hospital">
      <div className="mc-card">
        <div className="mc-toolbar">
          <h3 className="mc-card-title">Hospital Departments</h3>
          <button type="button" className="mc-btn mc-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Add Department
          </button>
        </div>
        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No departments yet" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Name</th><th>Code</th><th>Floor / Wing</th><th>Doctors</th><th>Status</th></tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id}>
                    <td><strong>{d.name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.description}</div></td>
                    <td>{d.code || '—'}</td>
                    <td>{d.floor_or_wing || '—'}</td>
                    <td>{d.doctors_count ?? 0}</td>
                    <td><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title="Add Department" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="mc-form-group">
            <label className="mc-label">Department Name</label>
            <input className="mc-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Code</label>
              <input className="mc-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Floor / Wing</label>
              <input className="mc-input" value={form.floor_or_wing} onChange={(e) => setForm({ ...form, floor_or_wing: e.target.value })} />
            </div>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Description</label>
            <textarea rows={3} className="mc-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }}>Create Department</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
