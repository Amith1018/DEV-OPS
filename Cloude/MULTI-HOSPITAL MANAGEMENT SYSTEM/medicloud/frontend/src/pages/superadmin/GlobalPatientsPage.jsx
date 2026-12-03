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
import { formatDate } from '../../utils/formatters';

export const GlobalPatientsPage = () => {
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
      const res = await superAdminService.listPatients({ page, search: debouncedSearch || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load patient accounts.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (pat) => {
    const next = pat.status === 'active' ? 'suspended' : 'active';
    try {
      await superAdminService.updatePatientStatus(pat.id, next);
      showToast(`Patient account ${next}.`, 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Global Patient Accounts" subtitle="Privacy-preserving account status governance (clinical notes excluded)">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input className="mc-input" placeholder="Search patient name, email, or mobile..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No patients found" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Patient</th><th>Contact</th><th>Primary Hospital</th><th>City</th><th>Registered</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.full_name}</strong></td>
                    <td>{p.email}<div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.mobile}</div></td>
                    <td>{p.primary_hospital_name || 'Multi-Hospital'}</td>
                    <td>{p.city || '—'}</td>
                    <td>{formatDate(p.created_at)}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td>
                      <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={() => toggleStatus(p)}>
                        {p.status === 'active' ? 'Suspend' : 'Reactivate'}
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
