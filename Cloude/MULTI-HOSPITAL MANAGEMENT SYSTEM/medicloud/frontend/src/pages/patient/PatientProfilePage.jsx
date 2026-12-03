import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { patientService } from '../../services/patientService';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const PatientProfilePage = () => {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await patientService.getProfile();
      setForm(res.patient);
    } catch {
      setError('Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await patientService.updateProfile(form);
      showToast('Profile saved.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="Manage personal demographics and emergency contact details">
      <ErrorBanner message={error} onRetry={load} />
      {loading || !form ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="mc-card" style={{ maxWidth: 720 }}>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Full Name</label>
              <input className="mc-input" value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Blood Group</label>
              <input className="mc-input" value={form.blood_group || ''} onChange={(e) => setForm({ ...form, blood_group: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Age</label>
              <input type="number" className="mc-input" value={form.age || ''} onChange={(e) => setForm({ ...form, age: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Gender</label>
              <select className="mc-select" value={form.gender || ''} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Emergency Contact Name</label>
              <input className="mc-input" value={form.emergency_contact_name || ''} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Emergency Contact Phone</label>
              <input className="mc-input" value={form.emergency_contact_phone || ''} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} />
            </div>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Address</label>
            <input className="mc-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
};
