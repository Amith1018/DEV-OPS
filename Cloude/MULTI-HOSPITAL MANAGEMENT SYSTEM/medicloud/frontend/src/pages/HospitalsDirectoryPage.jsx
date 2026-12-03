import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BedDouble, MapPin, Search, Stethoscope } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { publicService } from '../services/publicService';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/FeedbackStates';
import { StatusBadge } from '../components/StatusBadge';
import { useDebounce } from '../hooks/useDebounce';

export const HospitalsDirectoryPage = () => {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 300);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await publicService.listHospitals({ search: debouncedSearch });
      setItems(res.items || []);
    } catch {
      setError('Unable to load active hospitals.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PublicLayout>
      <div className="mc-container" style={{ padding: '36px 24px' }}>
        <div className="mc-toolbar">
          <div>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800 }}>MediCloud Hospital Directory</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Browse verified hospitals, departments, specialists, and live bed availability.
            </p>
          </div>
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input
              className="mc-input"
              placeholder="Search hospital, city, or state..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No hospitals matched" />
        ) : (
          <div className="mc-grid-3">
            {items.map((h) => (
              <div key={h.id} className="mc-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <h3 style={{ fontWeight: 700, fontSize: '1.05rem' }}>{h.name}</h3>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={13} /> {h.city}, {h.state}
                    </div>
                  </div>
                  <StatusBadge status={h.status} />
                </div>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                  {h.description || h.address}
                </p>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 14, color: 'var(--text-secondary)' }}>
                  <span><Stethoscope size={14} style={{ verticalAlign: 'middle' }} /> {h.doctors_count ?? 0} Doctors</span>
                  <span><BedDouble size={14} style={{ verticalAlign: 'middle' }} /> {h.available_beds ?? 0}/{h.total_beds ?? 0} Beds</span>
                </div>
                <Link to="/patient/book" className="mc-btn mc-btn-primary mc-btn-sm" style={{ width: '100%' }}>
                  Book Appointment
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
