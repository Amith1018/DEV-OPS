import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  UserPlus,
  Mail, 
  Smartphone, 
  Lock, 
  MapPin, 
  Calendar, 
  Send,
  ArrowLeft, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  RotateCcw,
  Clock,
  ChevronDown,
  Sparkles,
  Bell,
  ShieldCheck
} from 'lucide-react';

export const RegisterPage = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    mobile: '',
    password: '',
    confirm_password: '',
    gender: '',
    age: '',
    address: ''
  });

  // Steps: 1: 'form' (Account Details), 2: 'otp' (Verify Email), 3: 'success' (Get Started)
  const [activeStep, setActiveStep] = useState(1);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpInputRefs = useRef([]);

  const [resendCooldown, setResendCooldown] = useState(60);
  const [expiryCountdown, setExpiryCountdown] = useState(300); // 5 minutes

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const { register, verifyEmail, resendOtp } = useAuth();
  const navigate = useNavigate();

  // Cooldown timer for OTP step
  useEffect(() => {
    let timer;
    if (activeStep === 2) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        setExpiryCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [activeStep]);

  // Focus first OTP input when entering step 2
  useEffect(() => {
    if (activeStep === 2 && otpInputRefs.current[0]) {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [activeStep]);

  // Password requirements calculation
  const passLengthValid = formData.password.length >= 6;
  const passUpperValid = /[A-Z]/.test(formData.password);
  const passNumValid = /[0-9]/.test(formData.password);

  // Mask email for display in OTP step (e.g., r***l@example.com)
  const getMaskedEmail = (email) => {
    if (!email || !email.includes('@')) return email;
    const [name, domain] = email.split('@');
    if (name.length <= 2) return `${name[0]}***@${domain}`;
    return `${name[0]}***${name[name.length - 1]}@${domain}`;
  };

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    setError('');
  };

  // Step 1: Submit Details -> Trigger Gmail SMTP OTP
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Validations
    if (!formData.full_name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      setError('Please provide a valid email address.');
      return;
    }
    const cleanMobile = formData.mobile.replace(/\D/g, '');
    if (cleanMobile.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const ageNum = parseInt(formData.age, 10);
    if (!ageNum || ageNum < 1 || ageNum > 120) {
      setError('Please enter your age (between 1 and 120).');
      return;
    }
    if (!formData.gender) {
      setError('Please select your gender.');
      return;
    }
    if (!formData.address.trim()) {
      setError('Please enter your complete address.');
      return;
    }
    if (!passLengthValid || !passUpperValid || !passNumValid) {
      setError('Password must be at least 6 characters, with 1 uppercase letter and 1 number.');
      return;
    }
    if (formData.password !== formData.confirm_password) {
      setError('Passwords do not match. Please re-check.');
      return;
    }

    setLoading(true);
    try {
      const res = await register({
        full_name: formData.full_name.trim(),
        email: formData.email.trim().toLowerCase(),
        mobile: formData.mobile.trim(),
        password: formData.password,
        confirm_password: formData.confirm_password,
        gender: formData.gender,
        age: ageNum,
        address: formData.address.trim()
      });

      if (res.success && res.requires_otp) {
        setActiveStep(2);
        setResendCooldown(60);
        setExpiryCountdown(300);
        setSuccessMsg(res.message || 'OTP verification code has been dispatched to your email.');
      } else if (res.success) {
        setActiveStep(3);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your details and try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Handle 6-digit OTP input changes
  const handleOtpBoxChange = (index, value) => {
    const cleanVal = value.replace(/\D/g, '');
    if (!cleanVal && value !== '') return;

    const newDigits = [...otpDigits];
    newDigits[index] = cleanVal ? cleanVal.slice(-1) : '';
    setOtpDigits(newDigits);
    setError('');

    if (cleanVal && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').trim().replace(/\D/g, '');
    if (pasteData.length > 0) {
      const newDigits = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasteData[i] || '';
      }
      setOtpDigits(newDigits);
      const nextIndex = Math.min(pasteData.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const fullOtp = otpDigits.join('');

    if (fullOtp.length !== 6) {
      setError('Please enter all 6 digits of the verification code.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyEmail(formData.email.trim().toLowerCase(), fullOtp);
      if (res.success) {
        setActiveStep(3);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired OTP code. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setError('');
    setResending(true);
    try {
      const res = await resendOtp(formData.email.trim().toLowerCase());
      if (res.success) {
        setSuccessMsg('A fresh verification code has been dispatched to your email.');
        setResendCooldown(60);
        setExpiryCountdown(300);
        setOtpDigits(['', '', '', '', '', '']);
        otpInputRefs.current[0]?.focus();
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to resend code. Please try again shortly.';
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="carepulse-auth-canvas">
      {/* Decorative Bottom Wave */}
      <svg className="carepulse-bottom-wave" viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path 
          d="M0,50 C320,110 440,10 720,60 C1000,110 1200,20 1440,50 L1440,120 L0,120 Z" 
          fill="url(#blueWaveGrad)" 
          fillOpacity="0.85" 
        />
        <defs>
          <linearGradient id="blueWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0077e6" />
            <stop offset="50%" stopColor="#00b4d8" />
            <stop offset="100%" stopColor="#e0f2fe" />
          </linearGradient>
        </defs>
      </svg>

      <div className="carepulse-auth-container">
        {/* ================= Left Hero Column ================= */}
        <div className="carepulse-hero-left">
          <div className="carepulse-hero-badge">
            <Sparkles size={12} /> Join CarePulse
          </div>
          <h1 className="carepulse-hero-title">
            Create Your<br />Patient Account
          </h1>
          <p className="carepulse-hero-subtitle">
            Register to book appointments, get instant updates, and manage your health journey easily.
          </p>

          {/* Three Feature Cards */}
          <div className="carepulse-feature-card">
            <div className="carepulse-feature-icon-box">
              <Calendar size={18} />
            </div>
            <div>
              <div className="carepulse-feature-text-title">Book Appointments Easily</div>
              <div className="carepulse-feature-text-desc">Choose your doctor and preferred time.</div>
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
              <div className="carepulse-feature-text-title">Secure & Private</div>
              <div className="carepulse-feature-text-desc">Your health data is always protected.</div>
            </div>
          </div>
        </div>

        {/* ================= Right Floating Form Card ================= */}
        <div className="carepulse-form-card">
          {/* Card Header */}
          <div style={{ textAlign: 'center', marginBottom: '4px' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              background: '#e0f2fe',
              color: '#0077e6',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '2px'
            }}>
              <UserPlus size={16} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.15 }}>
              Create Your <span style={{ color: '#0077e6' }}>Account</span>
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.70rem', margin: '1px 0 4px' }}>
              Register to receive an Email OTP verification and start booking appointments.
            </p>
          </div>

          {/* 3-Step Progress Stepper */}
          <div className="carepulse-stepper">
            <div className="carepulse-stepper-node">
              <div 
                className="carepulse-stepper-circle"
                style={{
                  background: activeStep >= 1 ? '#0077e6' : '#f1f5f9',
                  color: activeStep >= 1 ? '#ffffff' : '#64748b',
                  border: activeStep >= 1 ? '1.5px solid #0077e6' : '1.5px solid #cbd5e1'
                }}
              >
                {activeStep > 1 ? <CheckCircle2 size={12} /> : 1}
              </div>
              <span 
                className="carepulse-stepper-label"
                style={{ color: activeStep === 1 ? '#0077e6' : activeStep > 1 ? '#059669' : '#64748b' }}
              >
                Account Details
              </span>
            </div>

            <div 
              className="carepulse-stepper-line"
              style={{ background: activeStep > 1 ? '#0077e6' : '#e2e8f0' }}
            />

            <div className="carepulse-stepper-node">
              <div 
                className="carepulse-stepper-circle"
                style={{
                  background: activeStep >= 2 ? (activeStep > 2 ? '#059669' : '#0077e6') : '#ffffff',
                  color: activeStep >= 2 ? '#ffffff' : '#64748b',
                  border: activeStep >= 2 ? (activeStep > 2 ? '1.5px solid #059669' : '1.5px solid #0077e6') : '1.5px solid #cbd5e1'
                }}
              >
                {activeStep > 2 ? <CheckCircle2 size={12} /> : 2}
              </div>
              <span 
                className="carepulse-stepper-label"
                style={{ color: activeStep === 2 ? '#0077e6' : activeStep > 2 ? '#059669' : '#94a3b8' }}
              >
                Verify Email
              </span>
            </div>

            <div 
              className="carepulse-stepper-line"
              style={{ background: activeStep === 3 ? '#059669' : '#e2e8f0' }}
            />

            <div className="carepulse-stepper-node">
              <div 
                className="carepulse-stepper-circle"
                style={{
                  background: activeStep === 3 ? '#059669' : '#ffffff',
                  color: activeStep === 3 ? '#ffffff' : '#64748b',
                  border: activeStep === 3 ? '1.5px solid #059669' : '1.5px solid #cbd5e1'
                }}
              >
                {activeStep === 3 ? <CheckCircle2 size={12} /> : 3}
              </div>
              <span 
                className="carepulse-stepper-label"
                style={{ color: activeStep === 3 ? '#059669' : '#94a3b8' }}
              >
                Get Started
              </span>
            </div>
          </div>

          {/* ================= STEP 1: Registration Form ================= */}
          {activeStep === 1 && (
            <div>
              {error && (
                <div className="form-alert form-alert-error" style={{ marginBottom: '6px', padding: '4px 8px', fontSize: '0.74rem' }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmitForm}>
                {/* Row 1: Full Name & Email Address */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '4px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                      Full Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div className="carepulse-input-wrap">
                      <User size={13} className="carepulse-input-icon" />
                      <input
                        type="text"
                        name="full_name"
                        className="carepulse-input"
                        placeholder="Enter your full name"
                        value={formData.full_name}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                      Email Address <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div className="carepulse-input-wrap">
                      <Mail size={13} className="carepulse-input-icon" />
                      <input
                        type="email"
                        name="email"
                        className="carepulse-input"
                        placeholder="Enter your email address"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Mobile Number & Age */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '4px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                      Mobile Number <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div className="carepulse-input-wrap">
                      <Smartphone size={13} className="carepulse-input-icon" />
                      <input
                        type="tel"
                        name="mobile"
                        className="carepulse-input"
                        placeholder="Enter 10-digit mobile"
                        value={formData.mobile}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                      Age <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div className="carepulse-input-wrap">
                      <Calendar size={13} className="carepulse-input-icon" />
                      <input
                        type="number"
                        name="age"
                        className="carepulse-input"
                        placeholder="Enter your age"
                        min="1"
                        max="120"
                        value={formData.age}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Row 3: Gender */}
                <div style={{ marginBottom: '4px' }}>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                    Gender <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="carepulse-input-wrap" style={{ maxWidth: '220px' }}>
                    <User size={13} className="carepulse-input-icon" />
                    <select
                      name="gender"
                      className="carepulse-select"
                      value={formData.gender}
                      onChange={handleChange}
                      required
                    >
                      <option value="" disabled>Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown size={13} style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                  </div>
                </div>

                {/* Row 4: Residential Address (Full Width, single line) */}
                <div style={{ marginBottom: '4px' }}>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                    Residential Address <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="carepulse-input-wrap">
                    <MapPin size={13} className="carepulse-input-icon" />
                    <input
                      type="text"
                      name="address"
                      className="carepulse-input"
                      placeholder="Enter your complete address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Row 5: Password & Confirm Password */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginBottom: '4px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                      Password <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div className="carepulse-input-wrap">
                      <Lock size={13} className="carepulse-input-icon" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        className="carepulse-input"
                        placeholder="Create a strong password"
                        value={formData.password}
                        onChange={handleChange}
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

                  <div>
                    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: '#0f172a', marginBottom: '1px' }}>
                      Confirm Password <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div className="carepulse-input-wrap">
                      <Lock size={13} className="carepulse-input-icon" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirm_password"
                        className="carepulse-input"
                        placeholder="Re-enter your password"
                        value={formData.confirm_password}
                        onChange={handleChange}
                        style={{ paddingRight: '28px' }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                        {showConfirmPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Password Requirements Strip */}
                <div className="carepulse-req-strip">
                  <span style={{ fontWeight: 700 }}>Password must contain:</span>
                  <div className="carepulse-req-item">
                    <span style={{ color: passLengthValid ? '#059669' : '#64748b', fontWeight: passLengthValid ? 700 : 400 }}>
                      {passLengthValid ? '✓' : '•'} At least 6 characters
                    </span>
                  </div>
                  <div className="carepulse-req-item">
                    <span style={{ color: passUpperValid ? '#059669' : '#64748b', fontWeight: passUpperValid ? 700 : 400 }}>
                      {passUpperValid ? '✓' : '•'} One uppercase letter
                    </span>
                  </div>
                  <div className="carepulse-req-item">
                    <span style={{ color: passNumValid ? '#059669' : '#64748b', fontWeight: passNumValid ? 700 : 400 }}>
                      {passNumValid ? '✓' : '•'} One number
                    </span>
                  </div>
                </div>

                {/* Main CTA Submit Button */}
                <button
                  type="submit"
                  className="carepulse-btn-submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="loading-spinner" style={{ width: '13px', height: '13px', borderTopColor: '#fff' }} />
                      <span>Sending Email OTP...</span>
                    </>
                  ) : (
                    <>
                      <Send size={13} />
                      <span>Continue to Email Verification</span>
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Sign In Link */}
              <div style={{ textAlign: 'center', marginTop: '4px', fontSize: '0.74rem', color: '#64748b' }}>
                Already have an account?{' '}
                <Link to="/login" style={{ color: '#0077e6', fontWeight: 700, textDecoration: 'none' }}>
                  Sign in here
                </Link>
              </div>
            </div>
          )}

          {/* ================= STEP 2: Email OTP Verification ================= */}
          {activeStep === 2 && (
            <div style={{ textAlign: 'center', padding: '6px 0' }}>
              <div 
                style={{ 
                  width: '38px', 
                  height: '38px', 
                  borderRadius: '50%', 
                  background: '#e0f2fe',
                  color: '#0077e6',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '6px'
                }}
              >
                <Mail size={18} />
              </div>

              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Verify Your Email
              </h3>
              <p style={{ color: '#64748b', fontSize: '0.74rem', marginTop: '2px', maxWidth: '340px', margin: '2px auto 0' }}>
                We've sent a 6-digit verification code via Gmail SMTP to{' '}
                <strong style={{ color: '#0077e6' }}>{getMaskedEmail(formData.email)}</strong>
              </p>

              {error && (
                <div className="form-alert form-alert-error" style={{ textAlign: 'left', marginTop: '8px', padding: '4px 8px', fontSize: '0.72rem' }}>
                  <AlertCircle size={13} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              {successMsg && (
                <div className="form-alert form-alert-success" style={{ textAlign: 'left', marginTop: '8px', padding: '4px 8px', fontSize: '0.72rem' }}>
                  <CheckCircle2 size={13} style={{ flexShrink: 0 }} />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* 6-box OTP input */}
              <form onSubmit={handleVerifyOtp} style={{ marginTop: '10px' }}>
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', margin: '10px 0' }} onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpInputRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      className="otp-box-input"
                      style={{ width: '36px', height: '40px', fontSize: '1.1rem', borderRadius: '6px' }}
                      value={digit}
                      onChange={(e) => handleOtpBoxChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '0.72rem', color: '#64748b', marginBottom: '8px' }}>
                  <Clock size={12} />
                  <span>Code expires in {Math.floor(expiryCountdown / 60)}:{(expiryCountdown % 60).toString().padStart(2, '0')}</span>
                </div>

                <button
                  type="submit"
                  className="carepulse-btn-submit"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="loading-spinner" style={{ width: '13px', height: '13px', borderTopColor: '#fff' }} />
                      <span>Verifying Code...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      <span>Verify & Complete Registration</span>
                    </>
                  )}
                </button>
              </form>

              {/* Resend and Change Email options */}
              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center' }}>
                <div>
                  {resendCooldown > 0 ? (
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      Resend code in <strong>{resendCooldown}s</strong>
                    </span>
                  ) : (
                    <button
                      onClick={handleResendOtp}
                      disabled={resending}
                      className="btn btn-secondary"
                      style={{ padding: '3px 10px', fontSize: '0.72rem', borderRadius: '5px' }}
                    >
                      <RotateCcw size={11} />
                      <span>{resending ? 'Sending...' : 'Resend OTP Code'}</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveStep(1);
                    setError('');
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0077e6',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px'
                  }}
                >
                  <ArrowLeft size={12} />
                  <span>Change email address or details</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= STEP 3: Success Screen ================= */}
          {activeStep === 3 && (
            <div style={{ textAlign: 'center', padding: '12px 6px' }}>
              <div 
                style={{ 
                  width: '46px', 
                  height: '46px', 
                  borderRadius: '50%', 
                  background: '#ecfdf5',
                  color: '#059669',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '8px',
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.2)'
                }}
              >
                <CheckCircle2 size={26} />
              </div>

              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Account Verified!
              </h3>
              <p style={{ color: '#64748b', fontSize: '0.78rem', marginTop: '4px', maxWidth: '300px', margin: '4px auto 0', lineHeight: 1.35 }}>
                Your CarePulse patient account has been verified and created successfully in our system.
              </p>

              <button
                onClick={() => navigate('/login', { state: { message: 'Account verified! Please sign in with your credentials.' } })}
                className="carepulse-btn-submit"
                style={{ maxWidth: '240px', margin: '12px auto 0' }}
              >
                <span>Proceed to Sign In</span>
                <Send size={13} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
