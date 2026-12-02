import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Lock, Mail, AlertCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export const AdminLoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your administrator email and security password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (res.success) {
        if (res.user.role !== 'admin') {
          // Reject normal users trying to access the admin portal
          setError('Access Denied: This portal is restricted to authorized hospital administrative staff only.');
          return;
        }
        navigate('/admin');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '30px 20px',
      background: 'radial-gradient(circle at 50% 30%, #0f172a 0%, #020617 100%)',
      color: '#ffffff'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '460px',
        background: '#1e293b',
        borderRadius: '20px',
        padding: '40px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        border: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            marginBottom: '16px',
            boxShadow: '0 10px 20px rgba(2, 132, 199, 0.3)'
          }}>
            <ShieldCheck size={32} />
          </div>
          <div style={{
            display: 'inline-block',
            background: 'rgba(2, 132, 199, 0.2)',
            color: '#38bdf8',
            fontSize: '0.75rem',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            padding: '4px 12px',
            borderRadius: '9999px',
            marginBottom: '8px',
            border: '1px solid rgba(56, 189, 248, 0.3)'
          }}>
            Authorized Staff Only
          </div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800', color: '#ffffff' }}>Hospital Admin Portal</h2>
          <p style={{ color: '#94a3b8', fontSize: '0.88rem', marginTop: '6px' }}>
            CarePulse Clinical & Administrative Management Console
          </p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '10px',
            padding: '12px 16px',
            fontSize: '0.88rem',
            color: '#fca5a5',
            marginBottom: '20px',
            display: 'flex',
            gap: '10px',
            alignItems: 'center'
          }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAdminSubmit}>
          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '8px' }}>
              Administrator Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@hospital.com"
              className="form-input"
              style={{
                background: '#0f172a',
                borderColor: '#334155',
                color: '#ffffff'
              }}
              required
              autoFocus
            />
          </div>

          <div className="form-group" style={{ marginBottom: '26px' }}>
            <label style={{ display: 'block', fontSize: '0.88rem', fontWeight: '600', color: '#cbd5e1', marginBottom: '8px' }}>
              Security Password
            </label>
            <div className="input-with-icon">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="form-input"
                style={{
                  background: '#0f172a',
                  borderColor: '#334155',
                  color: '#ffffff'
                }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="password-toggle-btn"
                style={{ color: '#94a3b8' }}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
              border: 'none',
              boxShadow: '0 6px 18px rgba(2, 132, 199, 0.4)'
            }}
            disabled={loading}
          >
            {loading ? <div className="spinner" style={{ width: '20px', height: '20px', borderWidth: '2px' }}></div> : 'Authenticate to Admin Console'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '28px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '20px' }}>
          <Link to="/" style={{ color: '#94a3b8', fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <ArrowLeft size={14} /> Back to Public Hospital Website
          </Link>
        </div>
      </div>
    </div>
  );
};
