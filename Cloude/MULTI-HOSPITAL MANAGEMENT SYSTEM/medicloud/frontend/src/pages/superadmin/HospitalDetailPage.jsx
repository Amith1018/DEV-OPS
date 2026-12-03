import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { StatusBadge } from '../../components/StatusBadge';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';

export const HospitalDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await superAdminService.getHospitalDetail(id);
      setData(res);
    } catch {
      setError('Failed to load hospital details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const h = data?.hospital;

  return (
    <DashboardLayout title={h ? h.name : 'Hospital Details'} subtitle="Comprehensive hospital oversight and live operational resources">
      <div style={{ marginBottom: 16 }}>
        <Link to="/superadmin/hospitals" className="mc-btn mc-btn-sm mc-btn-outline">
          <ArrowLeft size={14} /> Back to Hospitals
        </Link>
      </div>
      <ErrorBanner message={error} onRetry={load} />
      {loading || !h ? (
        <LoadingSpinner />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="mc-card">
            <div className="mc-card-header">
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{h.name} ({h.code})</h2>
                <div style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                  {h.address}, {h.city}, {h.state} · {h.email} · {h.phone}
                </div>
              </div>
              <StatusBadge status={h.status} />
            </div>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', fontSize: '0.88rem' }}>
              <span><strong>Reg #:</strong> {h.registration_number}</span>
              <span><strong>Doctors:</strong> {data.doctors?.length || 0}</span>
              <span><strong>Departments:</strong> {data.departments?.length || 0}</span>
              <span><strong>Free Beds:</strong> {h.available_beds ?? 0} / {h.total_beds ?? 0}</span>
            </div>
          </div>

          <div className="mc-grid-2">
            <div className="mc-card">
              <h3 className="mc-card-title" style={{ marginBottom: 12 }}>Hospital Administrators</h3>
              {(data.admins || []).map((a) => (
                <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <strong>{a.full_name}</strong>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{a.email} · {a.designation}</div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>

            <div className="mc-card">
              <h3 className="mc-card-title" style={{ marginBottom: 12 }}>Bed Availability Breakdown</h3>
              {(data.beds || []).map((b) => (
                <div key={b.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <span><strong>{b.category_name}</strong> ({b.category_code})</span>
                  <span>Free: <strong>{b.available_beds}</strong> / Total: {b.total_beds} (Occ: {b.occupied_beds})</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mc-card">
            <h3 className="mc-card-title" style={{ marginBottom: 12 }}>Doctors ({data.doctors?.length || 0})</h3>
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr><th>Doctor</th><th>Specialization</th><th>Department</th><th>Availability</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {(data.doctors || []).map((d) => (
                    <tr key={d.id}>
                      <td>{d.doctor_name}</td>
                      <td>{d.specialization}</td>
                      <td>{d.department_name || '—'}</td>
                      <td><StatusBadge status={d.availability_status} /></td>
                      <td><StatusBadge status={d.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
