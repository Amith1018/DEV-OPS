import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { doctorService } from '../../services/doctorService';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DoctorAvailabilityPage = () => {
  const { showToast } = useToast();
  const [availabilityStatus, setAvailabilityStatus] = useState('available');
  const [availableDays, setAvailableDays] = useState('');
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorService.getAvailability();
      setAvailabilityStatus(res.availability_status || 'available');
      setAvailableDays(res.available_days || '');
      setSchedule(res.schedule || []);
    } catch {
      setError('Failed to load availability schedule.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addWindow = () => {
    setSchedule((prev) => [
      ...prev,
      { day_of_week: 'Mon', start_time: '09:00', end_time: '13:00', slot_duration_minutes: 30, is_active: true },
    ]);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await doctorService.updateAvailability({
        availability_status: availabilityStatus,
        available_days: availableDays,
        schedule,
      });
      showToast('Working hours and availability updated.', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Availability & Working Hours" subtitle="Configure consultation time windows for patient booking">
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSave} className="mc-card">
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Live Availability Status</label>
              <select className="mc-select" value={availabilityStatus} onChange={(e) => setAvailabilityStatus(e.target.value)}>
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="on_leave">On Leave</option>
                <option value="offline">Offline</option>
              </select>
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Available Days Summary</label>
              <input className="mc-input" value={availableDays} onChange={(e) => setAvailableDays(e.target.value)} />
            </div>
          </div>

          <div className="mc-toolbar" style={{ marginTop: 12 }}>
            <h3 className="mc-card-title">Weekly Time Windows</h3>
            <button type="button" className="mc-btn mc-btn-sm mc-btn-outline" onClick={addWindow}>
              <Plus size={14} /> Add Time Window
            </button>
          </div>

          {schedule.map((row, idx) => (
            <div key={idx} className="mc-grid-4" style={{ alignItems: 'end', marginBottom: 10 }}>
              <div className="mc-form-group" style={{ marginBottom: 0 }}>
                <label className="mc-label">Day</label>
                <select className="mc-select" value={row.day_of_week} onChange={(e) => {
                  const next = [...schedule];
                  next[idx].day_of_week = e.target.value;
                  setSchedule(next);
                }}>
                  {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="mc-form-group" style={{ marginBottom: 0 }}>
                <label className="mc-label">Start (24h)</label>
                <input type="time" className="mc-input" value={row.start_time} onChange={(e) => {
                  const next = [...schedule];
                  next[idx].start_time = e.target.value;
                  setSchedule(next);
                }} />
              </div>
              <div className="mc-form-group" style={{ marginBottom: 0 }}>
                <label className="mc-label">End (24h)</label>
                <input type="time" className="mc-input" value={row.end_time} onChange={(e) => {
                  const next = [...schedule];
                  next[idx].end_time = e.target.value;
                  setSchedule(next);
                }} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" min="10" max="120" className="mc-input" value={row.slot_duration_minutes} onChange={(e) => {
                  const next = [...schedule];
                  next[idx].slot_duration_minutes = Number(e.target.value);
                  setSchedule(next);
                }} title="Slot duration (mins)" />
                <button type="button" className="mc-btn mc-btn-sm mc-btn-danger" onClick={() => setSchedule(schedule.filter((_, i) => i !== idx))}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}

          <button type="submit" className="mc-btn mc-btn-primary" style={{ marginTop: 16 }} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Availability'}
          </button>
        </form>
      )}
    </DashboardLayout>
  );
};
