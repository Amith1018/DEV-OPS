import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { patientService } from '../../services/patientService';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useDebounce } from '../../hooks/useDebounce';

export const PatientHospitalsPage = () => {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await patientService.listHospitals({ search: debouncedSearch || undefined });
      setItems(res.items || []);
    } catch {
      setError('Failed to load hospitals.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout title="Explore Hospitals" subtitle="Find active hospitals, specialist counts, and bed capacities">
      <div className="mc-toolbar">
        <div className="mc-search-box">
          <Search size={16} className="mc-search-icon" />
          <input className="mc-input" placeholder="Search hospitals by name or city..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState title="No active hospitals matched" />
      ) : (
        <div className="mc-grid-3">
          {items.map((h) => (
            <div key={h.id} className="mc-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <strong>{h.name}</strong>
                <StatusBadge status={h.status} />
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 10 }}>{h.city}, {h.state}</div>
              <div style={{ fontSize: '0.84rem', marginBottom: 14 }}>
                Doctors: <strong>{h.doctors_count ?? 0}</strong> · Free Beds: <strong>{h.available_beds ?? 0}</strong>
              </div>
              <Link to="/patient/book" className="mc-btn mc-btn-primary mc-btn-sm" style={{ width: '100%' }}>Book Here</Link>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};
