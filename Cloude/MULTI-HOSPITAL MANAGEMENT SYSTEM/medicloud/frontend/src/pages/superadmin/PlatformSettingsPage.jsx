import React, { useCallback, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { superAdminService } from '../../services/superAdminService';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const PlatformSettingsPage = () => {
  const { showToast } = useToast();
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await superAdminService.getSettings();
      setSettings(res.settings || []);
    } catch {
      setError('Failed to load platform settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (key, value) => {
    setSettings((prev) =>
      prev.map((s) => (s.setting_key === key ? { ...s, setting_value: value } : s))
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await superAdminService.updateSettings(settings);
      showToast('Platform settings saved.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Platform Settings" subtitle="Configure registration rules, security policies, announcements, and maintenance mode">
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="mc-card">
          {settings.map((s) => (
            <div key={s.setting_key} className="mc-form-group" style={{ paddingBottom: 12, borderBottom: '1px solid var(--border-light)' }}>
              <label className="mc-label">
                {s.setting_key} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({s.category})</span>
              </label>
              {s.description && <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>{s.description}</div>}
              {['true', 'false'].includes(String(s.setting_value).toLowerCase()) ? (
                <select className="mc-select" value={s.setting_value} onChange={(e) => handleChange(s.setting_key, e.target.value)}>
                  <option value="true">Enabled (true)</option>
                  <option value="false">Disabled (false)</option>
                </select>
              ) : (
                <input className="mc-input" value={s.setting_value || ''} onChange={(e) => handleChange(s.setting_key, e.target.value)} />
              )}
            </div>
          ))}
          <button type="submit" className="mc-btn mc-btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Platform Settings'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
};
