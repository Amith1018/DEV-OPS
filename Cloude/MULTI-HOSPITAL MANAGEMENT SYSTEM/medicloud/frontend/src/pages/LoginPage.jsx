import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ROLE_HOME_PATHS } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export const LoginPage = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      showToast('Signed in to MediCloud successfully.', 'success');
      navigate(ROLE_HOME_PATHS[res.user.role] || '/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mc-split-auth">
      <aside className="mc-split-aside">
        <div>
          <Link to="/" className="mc-brand" style={{ color: '#fff', marginBottom: 32 }}>
            <span className="mc-brand-icon">
              <Activity size={20} />
            </span>
            <span>MediCloud</span>
          </Link>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: '9999px',
              background: 'rgba(56, 189, 248, 0.16)',
              color: '#7dd3fc',
              fontSize: '0.78rem',
              fontWeight: 700,
              marginBottom: 14,
            }}
          >
            <ShieldCheck size={14} /> Connected Healthcare Care Pass
          </div>

          <h2 style={{ fontSize: '2rem', fontWeight: 800, lineHeight: 1.2, marginBottom: 12 }}>
            Healthcare Made Smarter &amp; Simpler
          </h2>
          <p style={{ color: '#cbd5e1', fontSize: '0.95rem', maxWidth: 440, marginBottom: 28 }}>
            Sign in to book appointments across trusted hospitals, track your upcoming visits, and view live emergency bed availability.
          </p>

          <div style={{ display: 'grid', gap: 12, maxWidth: 440 }}>
            <div className="mc-glass-panel" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <CalendarCheck size={20} color="#34d399" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Instant Slot Booking</div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Pick your preferred hospital, specialist, date, and open time slot.
                </div>
              </div>
            </div>
            <div className="mc-glass-panel" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <HeartPulse size={20} color="#38bdf8" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Personal Health Hub</div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Keep all your upcoming consultations and visit history in one place.
                </div>
              </div>
            </div>
            <div className="mc-glass-panel" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <Ambulance size={20} color="#f87171" />
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>24/7 Emergency Network</div>
                <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Check real-time ICU and ward availability across nearby hospitals.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          Need urgent care?{' '}
          <Link to="/emergency-network" style={{ color: '#7dd3fc', fontWeight: 700 }}>
            View Live Emergency Bed Availability →
          </Link>
        </div>
      </aside>

      <main className="mc-split-main">
        <div className="mc-split-form-box">
          <h1 style={{ fontSize: '1.65rem', fontWeight: 800, marginBottom: 4 }}>Sign in to MediCloud</h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 22 }}>
            Enter your email and password to access your healthcare account.
          </p>

          {error && (
            <div
              className="mc-error-text"
              style={{
                background: 'var(--danger-bg)',
                border: '1px solid var(--danger-border)',
                padding: '10px 12px',
                borderRadius: 8,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mc-form-group">
              <label className="mc-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} className="mc-search-icon" />
                <input
                  type="email"
                  className="mc-input"
                  style={{ paddingLeft: 38 }}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="mc-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="mc-label">Password</label>
                <Link to="/forgot-password" style={{ fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 600 }}>
                  Forgot password?
                </Link>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock size={16} className="mc-search-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="mc-input"
                  style={{ paddingLeft: 38, paddingRight: 40 }}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
            </div>

            <button
              type="submit"
              className="mc-btn mc-btn-primary"
              style={{ width: '100%', padding: '12px 18px', fontSize: '0.95rem', marginTop: 6 }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'} <ArrowRight size={17} />
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid var(--border-light)',
              textAlign: 'center',
              fontSize: '0.86rem',
              color: 'var(--text-secondary)',
            }}
          >
            New to MediCloud?{' '}
            <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
              Create an Account
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
