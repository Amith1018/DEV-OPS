import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useDebounce } from '../../hooks/useDebounce';

export const HospitalPatientsPage = () => {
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
      const res = await hospitalAdminService.listPatients({ page, search: debouncedSearch || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load hospital patients.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout title="Hospital Patients" subtitle="Patients associated with your hospital">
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
          <EmptyState title="No patients found for this hospital" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Mobile</th><th>Gender / Age</th><th>City</th><th>Status</th></tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.full_name}</strong></td>
                    <td>{p.email}</td>
                    <td>{p.mobile}</td>
                    <td>{p.gender || '—'} / {p.age ?? '—'}</td>
                    <td>{p.city || '—'}</td>
                    <td><StatusBadge status={p.status} /></td>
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
