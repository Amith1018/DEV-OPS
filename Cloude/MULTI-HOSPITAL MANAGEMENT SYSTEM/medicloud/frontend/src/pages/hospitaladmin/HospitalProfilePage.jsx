import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const HospitalProfilePage = () => {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hospitalAdminService.getProfile();
      setForm(res.hospital);
    } catch {
      setError('Failed to load hospital profile.');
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
      await hospitalAdminService.updateProfile(form);
      showToast('Hospital profile updated.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Hospital Profile" subtitle="Manage your hospital contact details, address, logo, and operational info">
      <ErrorBanner message={error} onRetry={load} />
      {loading || !form ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="mc-card">
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Hospital Name</label>
              <input className="mc-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Email</label>
              <input type="email" className="mc-input" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Phone</label>
              <input className="mc-input" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Website</label>
              <input className="mc-input" value={form.website || ''} onChange={(e) => setForm({ ...form, website: e.target.value })} />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">City</label>
              <input className="mc-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">State</label>
              <input className="mc-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} required />
            </div>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Logo URL (S3 / CDN)</label>
            <input className="mc-input" value={form.logo_url || ''} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} />
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Address</label>
            <input className="mc-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Operational Description</label>
            <textarea rows={3} className="mc-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Hospital Profile'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
};
