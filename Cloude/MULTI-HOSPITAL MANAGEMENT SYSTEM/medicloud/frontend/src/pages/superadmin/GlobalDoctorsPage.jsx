import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { useDebounce } from '../../hooks/useDebounce';
import { getErrorMessage } from '../../services/api';

export const GlobalDoctorsPage = () => {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await superAdminService.listDoctors({ page, search: debouncedSearch || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load global doctors.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (doc) => {
    const next = doc.status === 'active' ? 'inactive' : 'active';
    try {
      await superAdminService.updateDoctorStatus(doc.id, { status: next });
      showToast(`Doctor account set to ${next}.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Global Doctor Directory" subtitle="Monitor doctor verification, hospital assignment, and account status">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input className="mc-input" placeholder="Search doctor or specialization..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No doctors found" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Doctor</th><th>Hospital</th><th>Specialization</th><th>Verification</th><th>Availability</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((d) => (
                  <tr key={d.id}>
                    <td><strong>{d.doctor_name}</strong><div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{d.qualification}</div></td>
                    <td>{d.hospital_name}</td>
                    <td>{d.specialization}</td>
                    <td><StatusBadge status={d.verification_status} /></td>
                    <td><StatusBadge status={d.availability_status} /></td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>
                      <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={() => toggleStatus(d)}>
                        {d.status === 'active' ? 'Deactivate' : 'Activate'}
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
    </DashboardLayout>
  );
};
