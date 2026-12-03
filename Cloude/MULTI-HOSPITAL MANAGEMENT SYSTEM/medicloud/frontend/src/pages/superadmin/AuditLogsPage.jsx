import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useDebounce } from '../../hooks/useDebounce';
import { formatDateTime } from '../../utils/formatters';

export const AuditLogsPage = () => {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const debouncedAction = useDebounce(action, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await superAdminService.listAuditLogs({ page, action: debouncedAction || undefined });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load audit logs.');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedAction]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout title="Security Audit Logs" subtitle="Immutable governance trail of administrative, auth, and clinical workflow events">
      <div className="mc-card">
        <div className="mc-toolbar">
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input className="mc-input" placeholder="Filter by action (e.g. hospital.approved)..." value={action} onChange={(e) => setAction(e.target.value)} />
          </div>
        </div>
        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No audit logs found" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Timestamp</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th><th>IP</th></tr>
              </thead>
              <tbody>
                {items.map((l) => (
                  <tr key={l.id}>
                    <td>{formatDateTime(l.created_at)}</td>
                    <td>{l.actor_email || 'System'}</td>
                    <td>{l.actor_role}</td>
                    <td><code>{l.action}</code></td>
                    <td>{l.target_type} #{l.target_id || '—'}</td>
                    <td>{l.ip_address || '—'}</td>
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
