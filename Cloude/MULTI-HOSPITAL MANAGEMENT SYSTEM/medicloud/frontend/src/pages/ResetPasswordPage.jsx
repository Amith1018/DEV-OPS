import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../hooks/useToast';

export const ResetPasswordPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState(params.get('email') || '');
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await authService.resetPassword({ email, token, new_password: newPassword });
      showToast('Password reset successful. Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mc-auth-wrapper">
      <div className="mc-auth-card">
        <Link to="/" className="mc-brand" style={{ marginBottom: 18 }}>
          <span className="mc-brand-icon"><Activity size={20} /></span>
          <span>MediCloud</span>
        </Link>
        <h1 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 6 }}>Choose New Password</h1>
        {error && <div className="mc-error-text" style={{ background: 'var(--danger-bg)', padding: 10, borderRadius: 8, marginBottom: 12 }}>{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="mc-form-group">
            <label className="mc-label">Email</label>
            <input type="email" className="mc-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="mc-form-group">
            <label className="mc-label">Reset Token</label>
            <input className="mc-input" value={token} onChange={(e) => setToken(e.target.value)} required />
          </div>
          <div className="mc-form-group">
            <label className="mc-label">New Password</label>
            <input type="password" className="mc-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </div>
          <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
};
