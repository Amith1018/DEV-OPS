import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HeartPulse, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ArrowLeft, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  KeyRound,
  Sparkles
} from 'lucide-react';

export const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { resetPassword } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!token || !email) {
      setError('Invalid or incomplete password reset link. Please request a new link from the forgot password page.');
    }
  }, [token, email]);

  const passLengthValid = newPassword.length >= 6;
  const passUpperValid = /[A-Z]/.test(newPassword);
  const passNumValid = /[0-9]/.test(newPassword);

  const getPasswordStrength = () => {
    if (!newPassword) return { text: '', color: '#e2e8f0', width: '0%' };
    let score = 0;
    if (passLengthValid) score += 1;
    if (passUpperValid) score += 1;
    if (passNumValid) score += 1;
    if (newPassword.length >= 10 && /[^A-Za-z0-9]/.test(newPassword)) score += 1;

    switch (score) {
      case 1:
        return { text: 'Weak', color: '#ef4444', width: '25%' };
      case 2:
        return { text: 'Fair', color: '#f59e0b', width: '50%' };
      case 3:
        return { text: 'Good', color: '#0066cc', width: '75%' };
      case 4:
        return { text: 'Strong', color: '#059669', width: '100%' };
      default:
        return { text: '', color: '#e2e8f0', width: '0%' };
    }
  };

  const strength = getPasswordStrength();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token || !email) {
      setError('Missing reset token or email. Please request a new reset link.');
      return;
    }
    if (!passLengthValid || !passUpperValid || !passNumValid) {
      setError('Password must be at least 6 characters, contain 1 uppercase letter and 1 number.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({
        email,
        token,
        new_password: newPassword,
        confirm_password: confirmPassword
      });

      if (res.success) {
        navigate('/login', {
          state: {
            message: 'Your password has been successfully updated! Please sign in with your new credentials.'
          }
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password. Link may be expired or already used.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-split-wrapper">
      {/* ================= Left Branding Panel (~44%) ================= */}
      <div className="auth-branding-panel">
        <div>
          {/* CarePulse Logo */}
          <Link to="/" className="auth-brand-logo">
            <div className="auth-brand-logo-icon">
              <HeartPulse size={26} />
            </div>
            <div>
              <div className="auth-brand-logo-title">
                Care<span style={{ color: '#00b4d8' }}>Pulse</span>
              </div>
              <div className="auth-brand-logo-subtitle">
                Super Specialty Hospital
              </div>
            </div>
          </Link>

          {/* Heading & Subtitle */}
          <div style={{ marginTop: '48px', maxWidth: '440px' }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: 'rgba(255, 255, 255, 0.16)',
              backdropFilter: 'blur(10px)',
              fontSize: '0.8rem',
              fontWeight: '700',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#ffffff',
              marginBottom: '16px'
            }}>
              <Sparkles size={14} /> Security Update
            </span>
            <h1 style={{ fontSize: '2.3rem', fontWeight: '800', lineHeight: 1.2, color: '#ffffff', letterSpacing: '-0.02em' }}>
              Create New Password
            </h1>
            <p style={{ color: 'rgba(255, 255, 255, 0.88)', fontSize: '1rem', marginTop: '12px', lineHeight: 1.55 }}>
              Choose a strong, unique password to safeguard your medical profile and booking history.
            </p>
          </div>

          {/* Highlights */}
          <div className="auth-features-list">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Lock size={22} />
              </div>
              <div>
                <div className="auth-feature-title">High Strength Protection</div>
                <div className="auth-feature-desc">
                  Combine letters, numbers, and symbols to ensure maximum security.
                </div>
              </div>
            </div>

            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <ShieldCheck size={22} />
              </div>
              <div>
                <div className="auth-feature-title">Automatic Invalidation</div>
                <div className="auth-feature-desc">
                  Once successfully redeemed, this one-time reset link is permanently invalidated.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Badge */}
        <div style={{
          paddingTop: '20px',
          borderTop: '1px solid rgba(255, 255, 255, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.82rem',
          color: 'rgba(255, 255, 255, 0.82)'
        }}>
          <span>✦ Patient Security</span>
          <span>✦ Instant Session Sync</span>
          <span>✦ Encrypted Storage</span>
        </div>
      </div>

      {/* ================= Right Form Panel (~56%) ================= */}
      <div className="auth-form-panel">
        <div className="auth-form-card auth-form-card-compact">
          <div style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.9rem', fontWeight: '800', color: 'var(--dark-navy)', letterSpacing: '-0.02em' }}>
              Set New Password
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '6px' }}>
              Resetting credentials for <strong style={{ color: 'var(--primary)' }}>{email}</strong>
            </p>
          </div>

          {error && (
            <div className="form-alert form-alert-error" style={{ marginBottom: '20px' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* New Password */}
            <div className="form-group">
              <label className="form-label">
                New Password <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter new strong password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setError('');
                  }}
                  style={{ paddingLeft: '44px', paddingRight: '44px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Strength bar */}
              {newPassword && (
                <div style={{ marginTop: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Strength:</span>
                    <span style={{ fontSize: '0.78rem', fontWeight: '700', color: strength.color }}>{strength.text}</span>
                  </div>
                  <div style={{ width: '100%', height: '5px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: strength.width, height: '100%', background: strength.color, transition: 'all 0.3s ease' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="form-group" style={{ marginTop: '16px' }}>
              <label className="form-label">
                Confirm New Password <span style={{ color: 'var(--danger)' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <Lock size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Confirm your new password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setError('');
                  }}
                  style={{ paddingLeft: '44px', paddingRight: '44px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Password Requirements Checklist */}
            <div className="password-requirements-card">
              <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--dark-navy)', marginBottom: '6px' }}>
                Password Requirements:
              </div>
              <div className={`requirement-row ${passLengthValid ? 'valid' : ''}`}>
                <CheckCircle2 size={14} style={{ color: passLengthValid ? 'var(--success)' : '#cbd5e1' }} />
                <span>Minimum 6 characters</span>
              </div>
              <div className={`requirement-row ${passUpperValid ? 'valid' : ''}`}>
                <CheckCircle2 size={14} style={{ color: passUpperValid ? 'var(--success)' : '#cbd5e1' }} />
                <span>At least one uppercase letter (A-Z)</span>
              </div>
              <div className={`requirement-row ${passNumValid ? 'valid' : ''}`}>
                <CheckCircle2 size={14} style={{ color: passNumValid ? 'var(--success)' : '#cbd5e1' }} />
                <span>At least one number (0-9)</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: '1rem', marginTop: '24px' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="loading-spinner" style={{ width: '18px', height: '18px' }} />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <span>Update Password & Sign In</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: '24px' }}>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
              <ArrowLeft size={16} />
              <span>Back to Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
