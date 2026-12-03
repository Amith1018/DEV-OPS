import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { emergencyService } from '../../services/emergencyService';
import { StatusBadge } from '../../components/StatusBadge';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const PatientEmergencyRequestPage = () => {
  const { showToast } = useToast();
  const [hospitals, setHospitals] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    hospital_id: '',
    priority_level: 'high',
    required_bed_type: 'ICU',
    symptoms_summary: '',
    location_address: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hospRes, reqRes] = await Promise.all([
        emergencyService.getNetworkHospitals(),
        emergencyService.listRequests(),
      ]);
      setHospitals(hospRes.items || []);
      setRequests(reqRes.items || []);
    } catch {
      setError('Failed to load emergency data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await emergencyService.submitRequest({
        ...form,
        hospital_id: Number(form.hospital_id),
      });
      showToast('Emergency request submitted to hospital desk.', 'success');
      setForm({ hospital_id: '', priority_level: 'high', required_bed_type: 'ICU', symptoms_summary: '', location_address: '' });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Emergency Coordination" subtitle="Request urgent admission and track live hospital response">
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="mc-grid-2">
          <form onSubmit={handleSubmit} className="mc-card">
            <h3 className="mc-card-title" style={{ marginBottom: 14 }}>Submit Emergency Request</h3>
            <div className="mc-form-group">
              <label className="mc-label">Target Hospital</label>
              <select className="mc-select" value={form.hospital_id} onChange={(e) => setForm({ ...form, hospital_id: e.target.value })} required>
                <option value="">Select Hospital (with live beds)...</option>
                {hospitals.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name} — ICU Free: {h.icu_available}, General Free: {h.general_available}
                  </option>
                ))}
              </select>
            </div>
            <div className="mc-grid-2">
              <div className="mc-form-group">
                <label className="mc-label">Priority</label>
                <select className="mc-select" value={form.priority_level} onChange={(e) => setForm({ ...form, priority_level: e.target.value })}>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="moderate">Moderate</option>
                </select>
              </div>
              <div className="mc-form-group">
                <label className="mc-label">Bed Needed</label>
                <select className="mc-select" value={form.required_bed_type} onChange={(e) => setForm({ ...form, required_bed_type: e.target.value })}>
                  <option value="ICU">ICU</option>
                  <option value="General Ward">General Ward</option>
                  <option value="Emergency & Trauma">Emergency & Trauma</option>
                </select>
              </div>
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Location</label>
              <input className="mc-input" value={form.location_address} onChange={(e) => setForm({ ...form, location_address: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Symptoms / Urgency Notes</label>
              <textarea rows={3} className="mc-textarea" value={form.symptoms_summary} onChange={(e) => setForm({ ...form, symptoms_summary: e.target.value })} />
            </div>
            <button type="submit" className="mc-btn mc-btn-danger" style={{ width: '100%' }}>Send Emergency Alert</button>
          </form>

          <div className="mc-card">
            <h3 className="mc-card-title" style={{ marginBottom: 14 }}>My Emergency Requests</h3>
            {requests.length === 0 ? (
              <EmptyState title="No emergency requests submitted" />
            ) : (
              requests.map((r) => (
                <div key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{r.request_code} · {r.hospital_name}</strong>
                    <StatusBadge status={r.status} />
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Bed: {r.required_bed_type} | Priority: {r.priority_level} {r.response_notes ? `| Note: ${r.response_notes}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
