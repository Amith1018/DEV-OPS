import React, { useCallback, useEffect, useState } from 'react';
import { Ambulance, BedDouble, Phone, Search, Stethoscope } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { emergencyService } from '../services/emergencyService';
import { Modal } from '../components/Modal';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/FeedbackStates';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../services/api';

export const EmergencyNetworkPage = () => {
  const { showToast } = useToast();
  const [hospitals, setHospitals] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    requester_name: '',
    requester_phone: '',
    patient_name: '',
    patient_age: '',
    priority_level: 'high',
    required_bed_type: 'ICU',
    symptoms_summary: '',
    location_address: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await emergencyService.getNetworkHospitals({ search });
      setHospitals(res.items || []);
    } catch {
      setError('Failed to load live emergency network availability.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!selectedHospital) return;
    setSubmitting(true);
    try {
      const res = await emergencyService.submitRequest({
        ...form,
        hospital_id: selectedHospital.id,
      });
      showToast(`Emergency request ${res.emergency.request_code} sent to ${selectedHospital.name}.`, 'success');
      setSelectedHospital(null);
      setForm({
        requester_name: '',
        requester_phone: '',
        patient_name: '',
        patient_age: '',
        priority_level: 'high',
        required_bed_type: 'ICU',
        symptoms_summary: '',
        location_address: '',
      });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mc-container" style={{ padding: '36px 24px' }}>
        <div className="mc-toolbar">
          <div>
            <h1 style={{ fontSize: '1.65rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Ambulance color="#dc2626" /> MediCloud Emergency Network
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Compare live ICU beds, general ward capacity, and on-duty specialists across active hospitals. Priority levels support operational coordination only.
            </p>
          </div>
          <div className="mc-search-box">
            <Search size={16} className="mc-search-icon" />
            <input
              className="mc-input"
              placeholder="Filter by city or hospital..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <ErrorBanner message={error} onRetry={load} />
        {loading ? (
          <LoadingSpinner label="Fetching live hospital capacities..." />
        ) : hospitals.length === 0 ? (
          <EmptyState title="No emergency-capable hospitals found" />
        ) : (
          <div className="mc-card">
            <div className="mc-table-wrap">
              <table className="mc-table">
                <thead>
                  <tr>
                    <th>Hospital</th>
                    <th>City</th>
                    <th>ICU Beds (Free/Total)</th>
                    <th>General Beds</th>
                    <th>Available Doctors</th>
                    <th>Active Cases</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hospitals.map((h) => (
                    <tr key={h.id}>
                      <td>
                        <strong>{h.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          <Phone size={12} style={{ verticalAlign: 'middle' }} /> {h.phone}
                        </div>
                      </td>
                      <td>{h.city}, {h.state}</td>
                      <td>
                        <strong style={{ color: h.icu_available > 0 ? 'var(--success)' : 'var(--danger)' }}>
                          {h.icu_available}
                        </strong> / {h.icu_total}
                      </td>
                      <td>
                        <BedDouble size={14} style={{ verticalAlign: 'middle' }} /> {h.general_available} / {h.general_total}
                      </td>
                      <td>
                        <Stethoscope size={14} style={{ verticalAlign: 'middle' }} /> {h.available_doctors}
                      </td>
                      <td>{h.active_emergencies}</td>
                      <td>
                        <button
                          type="button"
                          className="mc-btn mc-btn-danger mc-btn-sm"
                          onClick={() => setSelectedHospital(h)}
                        >
                          Request Emergency
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <Modal
          open={Boolean(selectedHospital)}
          title={`Coordinate Emergency — ${selectedHospital?.name || ''}`}
          onClose={() => setSelectedHospital(null)}
        >
          <form onSubmit={handleRequestSubmit}>
            <div className="mc-grid-2">
              <div className="mc-form-group">
                <label className="mc-label">Requester Name</label>
                <input className="mc-input" value={form.requester_name} onChange={(e) => setForm({ ...form, requester_name: e.target.value })} required />
              </div>
              <div className="mc-form-group">
                <label className="mc-label">Contact Phone</label>
                <input className="mc-input" value={form.requester_phone} onChange={(e) => setForm({ ...form, requester_phone: e.target.value })} required />
              </div>
              <div className="mc-form-group">
                <label className="mc-label">Patient Name</label>
                <input className="mc-input" value={form.patient_name} onChange={(e) => setForm({ ...form, patient_name: e.target.value })} required />
              </div>
              <div className="mc-form-group">
                <label className="mc-label">Patient Age</label>
                <input type="number" className="mc-input" value={form.patient_age} onChange={(e) => setForm({ ...form, patient_age: e.target.value })} />
              </div>
              <div className="mc-form-group">
                <label className="mc-label">Operational Priority</label>
                <select className="mc-select" value={form.priority_level} onChange={(e) => setForm({ ...form, priority_level: e.target.value })}>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="moderate">Moderate</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div className="mc-form-group">
                <label className="mc-label">Required Bed Type</label>
                <select className="mc-select" value={form.required_bed_type} onChange={(e) => setForm({ ...form, required_bed_type: e.target.value })}>
                  <option value="ICU">ICU</option>
                  <option value="General Ward">General Ward</option>
                  <option value="Emergency & Trauma">Emergency & Trauma</option>
                </select>
              </div>
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Location / Pickup Address</label>
              <input className="mc-input" value={form.location_address} onChange={(e) => setForm({ ...form, location_address: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Operational Notes / Symptoms Summary</label>
              <textarea rows={3} className="mc-textarea" value={form.symptoms_summary} onChange={(e) => setForm({ ...form, symptoms_summary: e.target.value })} />
            </div>
            <button type="submit" className="mc-btn mc-btn-danger" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Dispatching...' : 'Submit Emergency Request'}
            </button>
          </form>
        </Modal>
      </div>
    </PublicLayout>
  );
};
