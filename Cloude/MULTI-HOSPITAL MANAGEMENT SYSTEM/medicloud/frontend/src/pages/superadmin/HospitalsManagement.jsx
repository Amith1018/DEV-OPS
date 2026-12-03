import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, CheckCircle2, Edit3, Eye, PauseCircle, PlayCircle, Plus, Search, XCircle } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Modal } from '../../components/Modal';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { getErrorMessage } from '../../services/api';

const EMPTY_FORM = {
  name: '',
  registration_number: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postal_code: '',
  website: '',
  description: '',
  emergency_capable: true,
  status: 'active',
};

export const HospitalsManagement = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await superAdminService.listHospitals({
        page,
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
      });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load hospitals.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (h) => {
    setEditing(h);
    setForm({
      name: h.name || '',
      registration_number: h.registration_number || '',
      email: h.email || '',
      phone: h.phone || '',
      address: h.address || '',
      city: h.city || '',
      state: h.state || '',
      postal_code: h.postal_code || '',
      website: h.website || '',
      description: h.description || '',
      emergency_capable: Boolean(h.emergency_capable),
      status: h.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await superAdminService.updateHospital(editing.id, form);
        showToast('Hospital updated successfully.', 'success');
      } else {
        await superAdminService.createHospital(form);
        showToast('Hospital registered successfully.', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLifecycle = async (action, h) => {
    setBusyId(h.id);
    try {
      if (action === 'approve') await superAdminService.approveHospital(h.id);
      if (action === 'reject') {
        const reason = window.prompt('Rejection reason:', 'Incomplete verification documents');
        if (reason === null) return;
        await superAdminService.rejectHospital(h.id, reason);
      }
      if (action === 'suspend') {
        const reason = window.prompt('Suspension reason:', 'Policy compliance review');
        if (reason === null) return;
        await superAdminService.suspendHospital(h.id, reason);
      }
      if (action === 'activate') await superAdminService.activateHospital(h.id);
      if (action === 'archive') {
        if (!window.confirm(`Archive and deactivate ${h.name}?`)) return;
        await superAdminService.archiveHospital(h.id);
      }
      showToast(`Hospital ${action} action completed.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardLayout title="Hospital Management" subtitle="Approve, monitor, suspend, and manage all platform hospitals">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
            <div className="mc-search-box">
              <Search size={16} className="mc-search-icon" />
              <input
                className="mc-input"
                placeholder="Search hospital name, code, or city..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="mc-select"
              style={{ width: 170 }}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <button type="button" className="mc-btn mc-btn-primary" onClick={openCreate}>
            <Plus size={16} /> Register Hospital
          </button>
        </div>

        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No hospitals found" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Hospital</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Doctors</th>
                  <th>Beds (Free/Total)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <strong>{h.name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {h.code} · {h.email}
                      </div>
                    </td>
                    <td>{h.city}, {h.state}</td>
                    <td><StatusBadge status={h.status} /></td>
                    <td>{h.doctors_count ?? 0}</td>
                    <td>{h.available_beds ?? 0} / {h.total_beds ?? 0}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <Link to={`/superadmin/hospitals/${h.id}`} className="mc-btn mc-btn-sm mc-btn-outline" title="View details">
                          <Eye size={14} />
                        </Link>
                        <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={() => openEdit(h)} title="Edit">
                          <Edit3 size={14} />
                        </button>
                        {h.status === 'pending' && (
                          <>
                            <button type="button" className="mc-btn mc-btn-sm mc-btn-success" disabled={busyId === h.id} onClick={() => handleLifecycle('approve', h)} title="Approve">
                              <CheckCircle2 size={14} />
                            </button>
                            <button type="button" className="mc-btn mc-btn-sm mc-btn-danger" disabled={busyId === h.id} onClick={() => handleLifecycle('reject', h)} title="Reject">
                              <XCircle size={14} />
                            </button>
                          </>
                        )}
                        {h.status === 'active' && (
                          <button type="button" className="mc-btn mc-btn-sm mc-btn-warning" disabled={busyId === h.id} onClick={() => handleLifecycle('suspend', h)} title="Suspend">
                            <PauseCircle size={14} />
                          </button>
                        )}
                        {h.status === 'suspended' && (
                          <button type="button" className="mc-btn mc-btn-sm mc-btn-success" disabled={busyId === h.id} onClick={() => handleLifecycle('activate', h)} title="Reactivate">
                            <PlayCircle size={14} />
                          </button>
                        )}
                        <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" disabled={busyId === h.id} onClick={() => handleLifecycle('archive', h)} title="Archive">
                          <Archive size={14} />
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

      <Modal open={modalOpen} title={editing ? `Edit ${editing.name}` : 'Register New Hospital'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave}>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Hospital Name</label>
              <input className="mc-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Registration Number</label>
              <input className="mc-input" value={form.registration_number} onChange={(e) => setForm({ ...form, registration_number: e.target.value })} disabled={Boolean(editing)} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Email</label>
              <input type="email" className="mc-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Phone</label>
              <input className="mc-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">City</label>
              <input className="mc-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">State</label>
              <input className="mc-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required />
            </div>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Address</label>
            <input className="mc-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Description</label>
            <textarea rows={3} className="mc-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }} disabled={saving}>
            {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Hospital'}
          </button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
