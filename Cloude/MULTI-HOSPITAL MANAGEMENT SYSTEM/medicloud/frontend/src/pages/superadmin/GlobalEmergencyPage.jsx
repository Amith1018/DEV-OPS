import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { emergencyService } from '../../services/emergencyService';
import { StatusBadge } from '../../components/StatusBadge';
import { Pagination } from '../../components/Pagination';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';

export const GlobalEmergencyPage = () => {
  const [requests, setRequests] = useState([]);
  const [networkHospitals, setNetworkHospitals] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [emgRes, netRes] = await Promise.all([
        superAdminService.listEmergencies({ page }),
        emergencyService.getNetworkHospitals(),
      ]);
      setRequests(emgRes.items || []);
      setPagination(emgRes.pagination);
      setNetworkHospitals(netRes.items || []);
    } catch {
      setError('Failed to load global emergency monitoring.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DashboardLayout title="Global Emergency Monitoring" subtitle="Live hospital ICU capacity and active emergency dispatches">
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="mc-card">
            <h3 className="mc-card-title" style={{ marginBottom: 12 }}>Hospital Emergency & Bed Capacity</h3>
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr><th>Hospital</th><th>City</th><th>ICU Free/Total</th><th>General Free/Total</th><th>Available Doctors</th><th>Active Emergencies</th></tr>
                </thead>
                <tbody>
                  {networkHospitals.map((h) => (
                    <tr key={h.id}>
                      <td><strong>{h.name}</strong></td>
                      <td>{h.city}</td>
                      <td>{h.icu_available} / {h.icu_total}</td>
                      <td>{h.general_available} / {h.general_total}</td>
                      <td>{h.available_doctors}</td>
                      <td>{h.active_emergencies}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mc-card">
            <h3 className="mc-card-title" style={{ marginBottom: 12 }}>Emergency Requests Log</h3>
            {requests.length === 0 ? (
              <EmptyState title="No emergency requests recorded" />
            ) : (
              <div className="mc-table-wrap">
                <table className="mc-table">
                  <thead>
                    <tr><th>Code</th><th>Hospital</th><th>Patient</th><th>Priority</th><th>Bed Type</th><th>Status</th><th>Assigned Doctor</th></tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.id}>
                        <td><strong>{r.request_code}</strong></td>
                        <td>{r.hospital_name}</td>
                        <td>{r.patient_name}</td>
                        <td><StatusBadge status={r.priority_level} /></td>
                        <td>{r.required_bed_type}</td>
                        <td><StatusBadge status={r.status} /></td>
                        <td>{r.assigned_doctor_name || 'Unassigned'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination pagination={pagination} onPageChange={setPage} />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
