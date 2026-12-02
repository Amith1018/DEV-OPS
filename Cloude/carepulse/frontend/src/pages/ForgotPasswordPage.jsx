import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  HeartPulse, 
  Mail, 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle2, 
  AlertCircle, 
  ShieldCheck, 
  Clock, 
  KeyRound,
  Sparkles
} from 'lucide-react';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { forgotPassword } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Please provide a valid registered email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(email.trim().toLowerCase());
      if (res.success) {
        setSubmitted(true);
        setSuccessMsg(res.message || 'If an account exists with this email, a password reset link has been dispatched.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process request. Please try again.');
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
              <Sparkles size={14} /> Account Recovery
            </span>
            <h1 style={{ fontSize: '2.3rem', fontWeight: '800', lineHeight: 1.2, color: '#ffffff', letterSpacing: '-0.02em' }}>
              Reset Your Password
            </h1>
            <p style={{ color: 'rgba(255, 255, 255, 0.88)', fontSize: '1rem', marginTop: '12px', lineHeight: 1.55 }}>
              Regain secure access to your CarePulse patient account in a few simple steps.
            </p>
          </div>

          {/* Feature Highlights */}
          <div className="auth-features-list">
            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Mail size={22} />
              </div>
              <div>
                <div className="auth-feature-title">Verified Email Delivery</div>
                <div className="auth-feature-desc">
                  We send a secure one-time reset link directly to your registered Gmail address.
                </div>
              </div>
            </div>

            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <Clock size={22} />
              </div>
              <div>
                <div className="auth-feature-title">15-Minute Expiration</div>
                <div className="auth-feature-desc">
                  For your safety, password reset links automatically expire after 15 minutes.
                </div>
              </div>
            </div>

            <div className="auth-feature-item">
              <div className="auth-feature-icon">
                <ShieldCheck size={22} />
              </div>
              <div>
                <div className="auth-feature-title">Encrypted Storage</div>
                <div className="auth-feature-desc">
                  Your updated password is encrypted using high-iteration cryptographic salting.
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
          <span>✦ Gmail SMTP Verified</span>
          <span>✦ Instant Recovery</span>
        </div>
      </div>

      {/* ================= Right Form Panel (~56%) ================= */}
      <div className="auth-form-panel">
        <div className="auth-form-card auth-form-card-compact">
          <div style={{ marginBottom: '28px' }}>
            <h2 style={{ fontSize: '1.9rem', fontWeight: '800', color: 'var(--dark-navy)', letterSpacing: '-0.02em' }}>
              Forgot Password?
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '6px' }}>
              Enter your registered email and we'll dispatch a secure reset link.
            </p>
          </div>

          {error && (
            <div className="form-alert form-alert-error" style={{ marginBottom: '20px' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {submitted ? (
            <div style={{ textAlign: 'center', padding: '10px 0' }}>
              <div 
                style={{ 
                  width: '68px', 
                  height: '68px', 
                  borderRadius: '20px', 
                  background: 'var(--success-bg)',
                  color: 'var(--success)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px',
                  boxShadow: '0 8px 24px rgba(5, 150, 105, 0.15)'
                }}
              >
                <CheckCircle2 size={36} />
              </div>

              <h3 style={{ fontSize: '1.4rem', fontWeight: '800', color: 'var(--dark-navy)' }}>
                Reset Link Dispatched!
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginTop: '10px', lineHeight: 1.55 }}>
                {successMsg}
              </p>

              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px 16px',
                fontSize: '0.86rem',
                color: 'var(--text-muted)',
                marginTop: '20px',
                textAlign: 'left'
              }}>
                ℹ️ Please check your inbox and spam folders. The link is active for <strong>15 minutes</strong>.
              </div>

              <div style={{ marginTop: '28px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <Link to="/login" className="btn btn-primary" style={{ padding: '12px' }}>
                  <span>Return to Sign In</span>
                </Link>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setEmail('');
                  }}
                  className="btn btn-secondary"
                  style={{ padding: '10px' }}
                >
                  Try another email
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">
                  Registered Email Address <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    className="form-input"
                    placeholder="e.g. rahul@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError('');
                    }}
                    style={{ paddingLeft: '44px' }}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '14px', fontSize: '1rem', marginTop: '24px' }}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="loading-spinner" style={{ width: '18px', height: '18px' }} />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <>
                    <span>Send Password Reset Link</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  <ArrowLeft size={16} />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
