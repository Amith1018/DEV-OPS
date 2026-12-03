import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { doctorService } from '../../services/doctorService';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';

export const DoctorPatientsPage = () => {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorService.listPatients({ page });
      setItems(res.items || []);
      setPagination(res.pagination);
    } catch {
      setError('Failed to load assigned patients.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout title="Assigned Patients" subtitle="Patients who have booked consultations with you">
      <div className="mc-card">
        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner />
        ) : items.length === 0 ? (
          <EmptyState title="No assigned patients yet" />
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Name</th><th>Gender / Age</th><th>Blood Group</th><th>Mobile</th><th>Clinical Notes Summary</th></tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.full_name}</strong></td>
                    <td>{p.gender || '—'} / {p.age ?? '—'}</td>
                    <td>{p.blood_group || '—'}</td>
                    <td>{p.mobile}</td>
                    <td>{p.medical_notes_summary || '—'}</td>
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
