import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  Mail, 
  Lock, 
  Send,
  Eye, 
  EyeOff, 
  AlertCircle, 
  CheckCircle2,
  Sparkles,
  Calendar,
  Bell,
  ShieldCheck,
  LogIn
} from 'lucide-react';

export const LoginPage = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check for remember me email
    const savedIdentifier = localStorage.getItem('carepulse_remember_email');
    if (savedIdentifier) {
      setIdentifier(savedIdentifier);
      setRememberMe(true);
    }

    if (location.state?.message) {
      setSuccessMsg(location.state.message);
    }
    const params = new URLSearchParams(location.search);
    if (params.get('session_expired')) {
      setError('Your session has expired. Please sign in again.');
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError('Please enter your email or registered mobile number and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(identifier.trim(), password);
      if (res.success) {
        if (rememberMe) {
          localStorage.setItem('carepulse_remember_email', identifier.trim());
        } else {
          localStorage.removeItem('carepulse_remember_email');
        }

        // If user is admin (accessed accidentally), route to /admin, else dashboard
        if (res.user.role === 'admin') {
          navigate('/admin');
        } else {
          const redirectPath = location.state?.from?.pathname || '/dashboard';
          navigate(redirectPath);
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid email/mobile or password. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="carepulse-auth-canvas">
      {/* Decorative Bottom Wave */}
      <svg className="carepulse-bottom-wave" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path 
          d="M0,50 C320,110 440,10 720,60 C1000,110 1200,20 1440,50 L1440,120 L0,120 Z" 
          fill="url(#blueWaveGradLogin)" 
          fillOpacity="0.85" 
        />
        <defs>
          <linearGradient id="blueWaveGradLogin" x1="0" y1="0" x2="1440" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0066cc" />
            <stop offset="50%" stopColor="#0080ff" />
            <stop offset="100%" stopColor="#00b4d8" />
          </linearGradient>
        </defs>
      </svg>

      <div className="carepulse-auth-container">
        {/* ================= Left Hero Column ================= */}
        <div className="carepulse-hero-left">
          <div className="carepulse-hero-badge">
            <Sparkles size={12} /> Patient Portal
          </div>
          <h1 className="carepulse-hero-title">
            Welcome Back to<br />CarePulse
          </h1>
          <p className="carepulse-hero-subtitle">
            Sign in to access your appointments, medical records, and healthcare services.
          </p>

          {/* Three Feature Cards */}
          <div className="carepulse-feature-card">
            <div className="carepulse-feature-icon-box">
              <Calendar size={18} />
            </div>
            <div>
              <div className="carepulse-feature-text-title">Manage Appointments</div>
              <div className="carepulse-feature-text-desc">View scheduled visits and doctor availability.</div>
            </div>
          </div>

          <div className="carepulse-feature-card">
            <div className="carepulse-feature-icon-box">
              <Bell size={18} />
            </div>
            <div>
              <div className="carepulse-feature-text-title">Real-time Notifications</div>
              <div className="carepulse-feature-text-desc">Get SMS & Email updates for your appointments.</div>
            </div>
          </div>

          <div className="carepulse-feature-card">
            <div className="carepulse-feature-icon-box">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="carepulse-feature-text-title">Secure & Confidential</div>
              <div className="carepulse-feature-text-desc">Your health data is protected 24/7.</div>
            </div>
          </div>
        </div>

        {/* ================= Right Floating Form Card ================= */}
        <div className="carepulse-form-card" style={{ maxWidth: '440px', padding: '18px 24px 16px' }}>
          {/* Card Header */}
          <div style={{ textAlign: 'center', marginBottom: '14px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: '#e0f2fe',
              color: '#0077e6',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '4px'
            }}>
              <LogIn size={18} />
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.2 }}>
              Welcome <span style={{ color: '#0077e6' }}>Back</span>
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.74rem', margin: '2px 0 0' }}>
              Sign in to access your CarePulse account.
            </p>
          </div>

          {successMsg && (
            <div className="form-alert form-alert-success" style={{ marginBottom: '8px', padding: '5px 8px', fontSize: '0.75rem' }}>
              <CheckCircle2 size={13} style={{ flexShrink: 0 }} />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="form-alert form-alert-error" style={{ marginBottom: '8px', padding: '5px 8px', fontSize: '0.75rem' }}>
              <AlertCircle size={13} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Email or Mobile identifier */}
            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
                Email Address or Mobile Number <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div className="carepulse-input-wrap">
                <Mail size={13} className="carepulse-input-icon" />
                <input
                  type="text"
                  className="carepulse-input"
                  placeholder="Enter your email or 10-digit mobile"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError('');
                  }}
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 700, color: '#0f172a', marginBottom: '2px' }}>
                Password <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div className="carepulse-input-wrap">
                <Lock size={13} className="carepulse-input-icon" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="carepulse-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  style={{ paddingRight: '28px' }}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute',
                    right: '6px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>

            {/* Remember Me and Forgot Password */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', marginBottom: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', fontSize: '0.74rem', color: '#64748b' }}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ accentColor: '#0077e6', width: '13px', height: '13px' }}
                />
                <span>Remember me</span>
              </label>

              <Link to="/forgot-password" style={{ fontSize: '0.74rem', fontWeight: 600, color: '#0077e6', textDecoration: 'none' }}>
                Forgot Password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="carepulse-btn-submit"
              disabled={loading}
              style={{ height: '34px', fontSize: '0.84rem' }}
            >
              {loading ? (
                <>
                  <div className="loading-spinner" style={{ width: '14px', height: '14px', borderTopColor: '#fff' }} />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <Send size={13} />
                  <span>Sign In to Your Account</span>
                </>
              )}
            </button>
          </form>

          {/* Bottom Switch Link */}
          <div style={{ textAlign: 'center', marginTop: '10px', fontSize: '0.74rem', color: '#64748b' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: '#0077e6', fontWeight: 700, textDecoration: 'none' }}>
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
