import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ROLE_HOME_PATHS } from '../context/AuthContext';

export const RegisterPage = () => {
  const { setSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('register');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    gender: 'Prefer not to say',
    age: '',
    city: '',
  });
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const passwordScore = (() => {
    const pw = form.password;
    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw) && pw.length >= 10) score += 1;
    return score;
  })();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.register(form);
      setCooldown(res.resend_cooldown_seconds || 60);
      setStep('verify');
      showToast('Verification OTP sent to your email.', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await authService.verifyOtp({ email: form.email, otp: otp.trim() });
      setSession(res);
      showToast('Account verified! Welcome to MediCloud.', 'success');
      navigate(ROLE_HOME_PATHS[res.user.role] || '/patient/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      const res = await authService.resendOtp({ email: form.email });
      setCooldown(res.resend_cooldown_seconds || 60);
      showToast('A fresh OTP has been sent to your email.', 'info');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="mc-split-auth">
      <aside className="mc-split-aside mc-split-aside-register">
        <div>
          <Link to="/" className="mc-brand" style={{ color: '#fff', marginBottom: 32 }}>
            <span className="mc-brand-icon">
              <Activity size={20} />
            </span>
            <span>MediCloud</span>
          </Link>

          <h2 style={{ fontSize: '1.95rem', fontWeight: 800, lineHeight: 1.2, marginBottom: 10 }}>
            Create Your Patient Care Pass
          </h2>
          <p style={{ color: '#cbd5e1', fontSize: '0.94rem', maxWidth: 420, marginBottom: 28 }}>
            One verified MediCloud account gives you access to book appointments, compare live ICU beds, and track consultations across all active hospitals.
          </p>

          <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
            <div className={`mc-step-item ${step === 'register' ? 'active' : ''}`}>
              <span className="mc-step-badge">1</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Patient Profile & Security</div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Enter your contact information and set a strong password.
                </div>
              </div>
            </div>
            <div className={`mc-step-item ${step === 'verify' ? 'active' : ''}`}>
              <span className="mc-step-badge">2</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Email OTP Verification</div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Confirm the 6-digit code sent to your inbox (5-minute validity).
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.82rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={16} color="#34d399" />
          Protected with Werkzeug password hashing &amp; 5-attempt OTP lock.
        </div>
      </aside>

      <main className="mc-split-main">
        <div className="mc-split-form-box" style={{ maxWidth: 520 }}>
          {step === 'register' ? (
            <>
              <h1 style={{ fontSize: '1.55rem', fontWeight: 800, marginBottom: 4 }}>Patient Registration</h1>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 18 }}>
                Complete your details to receive a 6-digit email verification code.
              </p>

              {error && (
                <div
                  className="mc-error-text"
                  style={{
                    background: 'var(--danger-bg)',
                    border: '1px solid var(--danger-border)',
                    padding: 10,
                    borderRadius: 8,
                    marginBottom: 14,
                  }}
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleRegister}>
                <div className="mc-form-group">
                  <label className="mc-label">Full Name</label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} className="mc-search-icon" />
                    <input
                      className="mc-input"
                      style={{ paddingLeft: 38 }}
                      placeholder="Aarav Sharma"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="mc-grid-2">
                  <div className="mc-form-group">
                    <label className="mc-label">Email Address</label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} className="mc-search-icon" />
                      <input
                        type="email"
                        className="mc-input"
                        style={{ paddingLeft: 38 }}
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Mobile Number</label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={16} className="mc-search-icon" />
                      <input
                        className="mc-input"
                        style={{ paddingLeft: 38 }}
                        placeholder="+919876543210"
                        value={form.mobile}
                        onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="mc-grid-3">
                  <div className="mc-form-group">
                    <label className="mc-label">Age</label>
                    <input
                      type="number"
                      min="0"
                      max="120"
                      className="mc-input"
                      placeholder="28"
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                    />
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">Gender</label>
                    <select className="mc-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option>Female</option>
                      <option>Male</option>
                      <option>Other</option>
                      <option>Prefer not to say</option>
                    </select>
                  </div>
                  <div className="mc-form-group">
                    <label className="mc-label">City</label>
                    <input
                      className="mc-input"
                      placeholder="Bengaluru"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                </div>

                <div className="mc-form-group">
                  <label className="mc-label">Password (min 8 chars, letters &amp; numbers)</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={16} className="mc-search-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="mc-input"
                      style={{ paddingLeft: 38, paddingRight: 40 }}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {form.password && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      {[1, 2, 3].map((lvl) => (
                        <div
                          key={lvl}
                          style={{
                            flex: 1,
                            height: 4,
                            borderRadius: 9999,
                            background:
                              passwordScore >= lvl
                                ? passwordScore === 3
                                  ? '#059669'
                                  : passwordScore === 2
                                    ? '#0284c7'
                                    : '#d97706'
                                : '#e2e8f0',
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="mc-btn mc-btn-primary"
                  style={{ width: '100%', padding: '12px 18px', fontSize: '0.95rem' }}
                  disabled={submitting}
                >
                  {submitting ? 'Sending OTP...' : 'Continue & Send Verification OTP'}
                </button>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                className="mc-btn mc-btn-outline mc-btn-sm"
                style={{ marginBottom: 14 }}
                onClick={() => setStep('register')}
              >
                <ArrowLeft size={14} /> Edit Details
              </button>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 4 }}>Verify Your Email</h1>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 18 }}>
                Enter the 6-digit OTP sent to <strong>{form.email}</strong> (valid for 5 minutes).
              </p>

              {error && (
                <div
                  className="mc-error-text"
                  style={{
                    background: 'var(--danger-bg)',
                    border: '1px solid var(--danger-border)',
                    padding: 10,
                    borderRadius: 8,
                    marginBottom: 14,
                  }}
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleVerify}>
                <div className="mc-form-group">
                  <label className="mc-label">6-Digit OTP Code</label>
                  <input
                    className="mc-input"
                    maxLength={6}
                    placeholder="000000"
                    style={{
                      letterSpacing: '0.45em',
                      textAlign: 'center',
                      fontSize: '1.45rem',
                      fontWeight: 800,
                      padding: '14px 12px',
                    }}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="mc-btn mc-btn-primary"
                  style={{ width: '100%', padding: '12px 18px', marginBottom: 12 }}
                  disabled={submitting}
                >
                  <CheckCircle2 size={17} /> {submitting ? 'Verifying...' : 'Verify & Activate Account'}
                </button>
              </form>

              <button
                type="button"
                className="mc-btn mc-btn-outline"
                style={{ width: '100%' }}
                disabled={cooldown > 0}
                onClick={handleResend}
              >
                <RefreshCw size={15} /> {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
              </button>
            </>
          )}

          <div
            style={{
              marginTop: 20,
              paddingTop: 16,
              borderTop: '1px solid var(--border-light)',
              textAlign: 'center',
              fontSize: '0.86rem',
            }}
          >
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Sign In
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
