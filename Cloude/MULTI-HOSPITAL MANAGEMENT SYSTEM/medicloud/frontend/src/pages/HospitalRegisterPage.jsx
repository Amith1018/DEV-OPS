import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

export const HospitalRegisterPage = () => {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    registration_number: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    website: '',
    description: '',
    emergency_capable: true,
    admin_name: '',
    admin_email: '',
    admin_mobile: '',
    admin_password: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authService.hospitalRegister(form);
      setSubmitted(true);
      showToast('Hospital application submitted for Super Admin review.', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mc-container" style={{ padding: '40px 24px', maxWidth: 820 }}>
        <div className="mc-card">
          {submitted ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <CheckCircle size={48} color="#059669" style={{ margin: '0 auto 12px' }} />
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 8 }}>Application Submitted!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
                Your hospital registration is now <strong>Pending</strong> Super Admin approval. Once approved, your hospital administrator can sign in and configure departments, doctors, and bed capacities.
              </p>
              <Link to="/login" className="mc-btn mc-btn-primary">Go to Sign In</Link>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <Building2 size={24} color="#0066cc" />
                <div>
                  <h1 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Partner Hospital Onboarding</h1>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Submit your facility and primary administrator details for MediCloud verification.
                  </p>
                </div>
              </div>
              {error && <div className="mc-error-text" style={{ background: 'var(--danger-bg)', padding: 10, borderRadius: 8, marginBottom: 14 }}>{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="mc-grid-2">
                  <div className="mc-form-group">
                    <label className="mc-label">Hospital Name</label>
                    <input className="mc-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Registration / License Number</label>
                    <input className="mc-input" value={form.registration_number} onChange={(e) => setForm({ ...form, registration_number: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Hospital Email</label>
                    <input type="email" className="mc-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Hospital Phone</label>
                    <input className="mc-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">City</label>
                    <input className="mc-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">State</label>
                    <input className="mc-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required />
                  </div>
                </div>
                <div className="mc-form-group">
                  <label className="mc-label">Full Address</label>
                  <input className="mc-input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
                </div>

                <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid var(--border-light)' }} />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12 }}>Primary Hospital Administrator</h3>

                <div className="mc-grid-2">
                  <div className="mc-form-group">
                    <label className="mc-label">Admin Full Name</label>
                    <input className="mc-input" value={form.admin_name} onChange={(e) => setForm({ ...form, admin_name: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Admin Email</label>
                    <input type="email" className="mc-input" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Admin Mobile</label>
                    <input className="mc-input" value={form.admin_mobile} onChange={(e) => setForm({ ...form, admin_mobile: e.target.value })} required />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Admin Password</label>
                    <input type="password" className="mc-input" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} required />
                  </div>
                </div>

                <button type="submit" className="mc-btn mc-btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting Application...' : 'Submit Hospital Application'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
};
