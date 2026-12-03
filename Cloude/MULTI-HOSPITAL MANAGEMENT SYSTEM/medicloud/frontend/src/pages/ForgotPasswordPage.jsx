import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, MailCheck } from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSent(true);
      setMessage(res.message);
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
        <h1 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 6 }}>Reset Password</h1>
        {sent ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success)', marginBottom: 10 }}>
              <MailCheck size={20} /> <strong>Check your inbox</strong>
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 16 }}>{message}</p>
            <Link to="/login" className="mc-btn mc-btn-primary" style={{ width: '100%' }}>Back to Sign In</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              Enter your registered email to receive a 15-minute password reset link.
            </p>
            {error && <div className="mc-error-text" style={{ marginBottom: 10 }}>{error}</div>}
            <div className="mc-form-group">
              <label className="mc-label">Email Address</label>
              <input type="email" className="mc-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button type="submit" className="mc-btn mc-btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
