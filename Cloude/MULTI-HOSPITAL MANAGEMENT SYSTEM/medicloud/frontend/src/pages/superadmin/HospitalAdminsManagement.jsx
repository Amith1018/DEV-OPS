import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { getErrorMessage } from '../../services/api';

export const HospitalAdminsManagement = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    hospital_id: '',
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    designation: 'Hospital Administrator',
  });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [adminsRes, hospRes] = await Promise.all([
        superAdminService.listAdmins({ page, search: debouncedSearch || undefined }),
        superAdminService.listHospitals({ per_page: 100 }),
      ]);
      setItems(adminsRes.items || []);
      setPagination(adminsRes.pagination);
      setHospitals(hospRes.items || []);
    } catch {
      setError('Failed to load hospital administrators.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await superAdminService.createAdmin({ ...form, hospital_id: Number(form.hospital_id) });
      showToast('Hospital Administrator created and assigned.', 'success');
      setModalOpen(false);
      setForm({ hospital_id: '', full_name: '', email: '', mobile: '', password: '', designation: 'Hospital Administrator' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (admin) => {
    const next = admin.status === 'active' ? 'inactive' : 'active';
    try {
      await superAdminService.toggleAdminStatus(admin.id, next);
      showToast(`Administrator marked ${next}.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Hospital Administrators" subtitle="Create, assign, and manage hospital-level administrators">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input className="mc-input" placeholder="Search admin name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="button" className="mc-btn mc-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> Create Hospital Admin
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No hospital administrators found" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Name</th><th>Email / Mobile</th><th>Assigned Hospital</th><th>Designation</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.full_name}</strong></td>
                    <td>{a.email}<div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.mobile}</div></td>
                    <td>{a.hospital_name} <StatusBadge status={a.hospital_status} /></td>
                    <td>{a.designation}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={() => toggleStatus(a)}>
                        {a.status === 'active' ? 'Deactivate' : 'Activate'}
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

      <Modal open={modalOpen} title="Assign New Hospital Administrator" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate}>
          <div className="mc-form-group">
            <label className="mc-label">Assigned Hospital</label>
            <select className="mc-select" value={form.hospital_id} onChange={(e) => setForm({ ...form, hospital_id: e.target.value })} required>
              <option value="">Select Hospital...</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>{h.name} ({h.status})</option>
              ))}
            </select>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Full Name</label>
            <input className="mc-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
          </div>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Email</label>
              <input type="email" className="mc-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Mobile</label>
              <input className="mc-input" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
            </div>
          </div>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Designation</label>
              <input className="mc-input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Temporary Password</label>
              <input type="password" className="mc-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }} disabled={saving}>
            {saving ? 'Creating...' : 'Create Administrator'}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
