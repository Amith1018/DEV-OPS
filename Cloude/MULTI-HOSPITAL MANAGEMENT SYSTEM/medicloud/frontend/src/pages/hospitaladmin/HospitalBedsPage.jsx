import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Save } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { hospitalAdminService } from '../../services/hospitalAdminService';
import { Modal } from '../../components/Modal';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';

export const HospitalBedsPage = () => {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState(null);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [newCat, setNewCat] = useState({ name: '', code: '', is_icu: false, total_beds: 10, occupied_beds: 0, reserved_beds: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await hospitalAdminService.getBeds();
      const cats = res.categories || [];
      setCategories(cats);
      setSummary(res.summary);
      const map = {};
      cats.forEach((c) => {
        map[c.id] = {
          total_beds: c.availability?.total_beds ?? 0,
          occupied_beds: c.availability?.occupied_beds ?? 0,
          reserved_beds: c.availability?.reserved_beds ?? 0,
        };
      });
      setEdits(map);
    } catch {
      setError('Failed to load hospital bed categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (catId) => {
    const row = edits[catId];
    if (Number(row.occupied_beds) + Number(row.reserved_beds) > Number(row.total_beds)) {
      showToast('Occupied and reserved beds cannot exceed total capacity.', 'error');
      return;
    }
    try {
      await hospitalAdminService.updateBedCounts({ category_id: catId, ...row });
      showToast('Bed capacity updated.', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    try {
      await hospitalAdminService.addBedCategory(newCat);
      showToast('Bed category created.', 'success');
      setModalOpen(false);
      setNewCat({ name: '', code: '', is_icu: false, total_beds: 10, occupied_beds: 0, reserved_beds: 0 });
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Bed Availability Management" subtitle="Track ICU, General Ward, and Trauma capacities in real time">
      <ErrorBanner message={error} onRetry={load} />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="mc-card">
          <div className="mc-toolbar">
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.9rem' }}>
              <span><strong>Total:</strong> {summary?.total_beds ?? 0}</span>
              <span><strong>Occupied:</strong> {summary?.occupied_beds ?? 0}</span>
              <span><strong>Reserved:</strong> {summary?.reserved_beds ?? 0}</span>
              <span style={{ color: 'var(--success)' }}><strong>Available:</strong> {summary?.available_beds ?? 0}</span>
            </div>
            <button type="button" className="mc-btn mc-btn-primary" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> Add Bed Category
            </button>
          </div>

          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr><th>Category</th><th>ICU</th><th>Total Beds</th><th>Occupied</th><th>Reserved</th><th>Available</th><th>Save</th></tr>
              </thead>
              <tbody>
                {categories.map((c) => {
                  const row = edits[c.id] || { total_beds: 0, occupied_beds: 0, reserved_beds: 0 };
                  const available = Math.max(0, Number(row.total_beds) - Number(row.occupied_beds) - Number(row.reserved_beds));
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.name}</strong> ({c.code})</td>
                      <td>{c.is_icu ? 'Yes' : 'No'}</td>
                      <td><input type="number" min="0" className="mc-input" style={{ width: 90 }} value={row.total_beds} onChange={(e) => setEdits({ ...edits, [c.id]: { ...row, total_beds: Number(e.target.value) } })} /></td>
                      <td><input type="number" min="0" className="mc-input" style={{ width: 90 }} value={row.occupied_beds} onChange={(e) => setEdits({ ...edits, [c.id]: { ...row, occupied_beds: Number(e.target.value) } })} /></td>
                      <td><input type="number" min="0" className="mc-input" style={{ width: 90 }} value={row.reserved_beds} onChange={(e) => setEdits({ ...edits, [c.id]: { ...row, reserved_beds: Number(e.target.value) } })} /></td>
                      <td><strong>{available}</strong></td>
                      <td>
                        <button type="button" className="mc-btn mc-btn-sm mc-btn-primary" onClick={() => handleUpdate(c.id)}>
                          <Save size={14} /> Update
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={modalOpen} title="Add Bed Category" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddCategory}>
          <div className="mc-grid-2">
            <div className="mc-form-group">
              <label className="mc-label">Category Name</label>
              <input className="mc-input" value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Code</label>
              <input className="mc-input" value={newCat.code} onChange={(e) => setNewCat({ ...newCat, code: e.target.value })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Total Beds</label>
              <input type="number" min="0" className="mc-input" value={newCat.total_beds} onChange={(e) => setNewCat({ ...newCat, total_beds: Number(e.target.value) })} required />
            </div>
            <div className="mc-form-group">
              <label className="mc-label">Occupied Beds</label>
              <input type="number" min="0" className="mc-input" value={newCat.occupied_beds} onChange={(e) => setNewCat({ ...newCat, occupied_beds: Number(e.target.value) })} />
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: '0.88rem' }}>
            <input type="checkbox" checked={newCat.is_icu} onChange={(e) => setNewCat({ ...newCat, is_icu: e.target.checked })} />
            Critical Care / ICU Category
          </label>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }}>Save Bed Category</button>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
