import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { getErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

export const HospitalDoctorsPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    doctor_name: '',
    email: '',
    mobile: '',
    password: '',
    department_id: '',
    specialization: '',
    qualification: 'MBBS, MD',
    experience_years: 5,
    consultation_fee: 600,
    available_days: 'Mon, Tue, Wed, Thu, Fri',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [docRes, deptRes] = await Promise.all([
        hospitalAdminService.listDoctors({ page, search: debouncedSearch || undefined }),
        hospitalAdminService.listDepartments(),
      ]);
      setItems(docRes.items || []);
      setPagination(docRes.pagination);
      setDepartments(deptRes.items || []);
    } catch {
      setError('Failed to load doctors.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await hospitalAdminService.createDoctor({
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
      });
      showToast('Doctor added to hospital.', 'success');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const toggleStatus = async (doc) => {
    const next = doc.status === 'active' ? 'inactive' : 'active';
    try {
      await hospitalAdminService.updateDoctor(doc.id, { status: next });
      showToast(`Doctor marked ${next}.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete Dr. ${doc.doctor_name}?`)) return;
    try {
      await hospitalAdminService.deleteDoctor(doc.id);
      showToast('Doctor deleted.', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Hospital Doctors" subtitle="Manage doctors, department assignments, and schedules">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input className="mc-input" placeholder="Search doctor or specialization..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="button" className="mc-btn mc-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Add Doctor
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No doctors added yet" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Doctor</th><th>Department</th><th>Specialization</th><th>Fee</th><th>Availability</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id}>
                    <td><strong>{d.doctor_name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.email}</div></td>
                    <td>{d.department_name || 'Unassigned'}</td>
                    <td>{d.specialization}</td>
                    <td>{formatCurrency(d.consultation_fee)}</td>
                    <td><StatusBadge status={d.availability_status} /></td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={() => toggleStatus(d)}>
                          {d.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                        <button type="button" className="mc-btn mc-btn-sm mc-btn-danger" onClick={() => handleDelete(d)} title="Delete doctor">
                          <Trash2 size={14} />
                        </button>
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

      <Modal open={modalOpen} title="Add Doctor Account" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Doctor Name</label>
              <input className="mc-input" value={form.doctor_name} onChange={(e) => setForm({ ...form, doctor_name: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Department</label>
              <select className="mc-select" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
                <option value="">General</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Email</label>
              <input type="email" className="mc-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Mobile</label>
              <input className="mc-input" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Specialization</label>
              <input className="mc-input" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Qualification</label>
              <input className="mc-input" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Consultation Fee</label>
              <input type="number" className="mc-input" value={form.consultation_fee} onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Temporary Password</label>
              <input type="password" className="mc-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }}>Create Doctor</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
