import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { doctorService } from '../../services/doctorService';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const DoctorProfilePage = () => {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorService.getProfile();
      setForm(res.doctor);
    } catch {
      setError('Failed to load doctor profile.');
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
      await doctorService.updateProfile(form);
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Doctor Profile" subtitle="View hospital assignment and update consultation profile">
      <ErrorBanner message={error} onRetry={load} />
      {loading || !form ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="mc-card">
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Doctor Name</label>
              <input className="mc-input" value={form.doctor_name} disabled />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Assigned Hospital & Department</label>
              <input className="mc-input" value={`${form.hospital_name || ''} — ${form.department_name || 'General'}`} disabled />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Qualification</label>
              <input className="mc-input" value={form.qualification || ''} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Consultation Fee</label>
              <input type="number" className="mc-input" value={form.consultation_fee || 0} onChange={(e) => setForm({ ...form, consultation_fee: Number(e.target.value) })} />
            </div>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Biography</label>
            <textarea rows={3} className="mc-textarea" value={form.bio || ''} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
};
