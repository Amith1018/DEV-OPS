import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, 
  Clock, 
  Stethoscope, 
  User, 
  CheckCircle2, 
  AlertCircle, 
  Phone, 
  CreditCard, 
  FileText, 
  ArrowLeft,
  Sparkles,
  Send,
  Mail
} from 'lucide-react';

export const BookAppointmentPage = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  
  // Tomorrow's date formatted as YYYY-MM-DD for sensible default
  const todayStr = new Date().toISOString().split('T')[0];
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [appointmentTime, setAppointmentTime] = useState('10:00 AM');
  const [reason, setReason] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const availableSlots = [
    '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', 
    '11:30 AM', '12:00 PM', '02:00 PM', '02:30 PM', 
    '03:30 PM', '04:30 PM', '05:00 PM', '06:00 PM'
  ];

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        if (res.data.success) {
          const docs = res.data.doctors;
          setDoctors(docs);
          
          // Extract unique departments
          const depts = Array.from(new Set(docs.map(d => d.specialization)));
          setDepartments(depts);

          // Check if preselected from Home page
          const preId = location.state?.preselectedDoctorId;
          if (preId) {
            setSelectedDoctorId(String(preId));
            const found = docs.find(d => d.id === preId);
            if (found) setSelectedDept(found.specialization);
          } else if (docs.length > 0) {
            setSelectedDoctorId(String(docs[0].id));
          }
        }
      } catch (err) {
        setError('Failed to fetch available doctors. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
  }, [location.state]);

  // Filter doctors by chosen department
  const filteredDoctors = selectedDept === 'All'
    ? doctors
    : doctors.filter(d => d.specialization === selectedDept);

  const currentDoctor = doctors.find(d => String(d.id) === String(selectedDoctorId));

  const handleDeptChange = (dept) => {
    setSelectedDept(dept);
    const inDept = dept === 'All' ? doctors : doctors.filter(d => d.specialization === dept);
    if (inDept.length > 0) {
      setSelectedDoctorId(String(inDept[0].id));
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedDoctorId) {
      setError('Please select a doctor.');
      return;
    }
    if (!appointmentDate) {
      setError('Please select an appointment date.');
      return;
    }
    if (!appointmentTime) {
      setError('Please select an appointment time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        doctor_id: parseInt(selectedDoctorId),
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        reason: reason.trim() || 'General Consultation'
      };

      const res = await api.post('/appointments', payload);
      if (res.data.success) {
        setConfirmedBooking(res.data.appointment);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to book appointment. Please try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // If booking confirmed, show receipt card
  if (confirmedBooking) {
    return (
      <div className="page-wrapper" style={{ justifyContent: 'center', alignItems: 'center', padding: '50px 20px', background: 'var(--bg-app)' }}>
        <div className="card" style={{ width: '100%', maxWidth: '640px', padding: '36px', textAlign: 'center', boxShadow: 'var(--shadow-xl)' }}>
          <div 
            style={{ 
              width: '70px', 
              height: '70px', 
              borderRadius: '50%', 
              background: 'var(--success-bg)', 
              color: 'var(--success)', 
              display: 'inline-flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              marginBottom: '20px'
            }}
          >
            <CheckCircle2 size={40} />
          </div>

          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--dark-navy)', marginBottom: '8px' }}>
            Appointment Booked Successfully!
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px' }}>
            Your consultation request is registered in the hospital database. Real-time notifications have been dispatched.
          </p>

          {/* Email & SMS Notification Badges */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '28px', textAlign: 'left' }}>
            <div style={{ background: 'var(--primary-50)', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Mail size={18} color="var(--primary)" />
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                Email sent to: <strong>{user?.email}</strong>
              </div>
            </div>

            <div style={{ background: '#ecfeff', border: '1px solid #a5f3fc', borderRadius: '12px', padding: '12px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Send size={18} color="#0891b2" />
              <div style={{ fontSize: '0.82rem', color: '#155e75' }}>
                SMS sent to: <strong>{confirmedBooking.patient_mobile || user?.mobile}</strong>
              </div>
            </div>
          </div>

          {/* Receipt Details Box */}
          <div style={{ background: 'var(--bg-subtle)', borderRadius: '16px', padding: '24px', textAlign: 'left', marginBottom: '30px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-light)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Appointment ID:</span>
              <strong style={{ color: 'var(--primary)', fontSize: '1.05rem', fontFamily: 'monospace' }}>
                {confirmedBooking.appointment_code}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Patient Name:</span>
              <strong style={{ color: 'var(--dark-navy)' }}>{confirmedBooking.patient_name || user?.full_name}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Doctor:</span>
              <strong style={{ color: 'var(--dark-navy)' }}>
                {confirmedBooking.doctor_name}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Department:</span>
              <strong style={{ color: 'var(--dark-navy)' }}>{confirmedBooking.doctor_specialization}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Date & Time:</span>
              <strong style={{ color: 'var(--dark-navy)' }}>{confirmedBooking.appointment_date} at {confirmedBooking.appointment_time}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Consultation Fee:</span>
              <strong style={{ color: 'var(--success)', fontSize: '1.05rem' }}>₹{confirmedBooking.consultation_fee} (Pay at Reception)</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Status:</span>
              <span className="badge badge-pending">Pending Approval</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '14px', justifyContent: 'center' }}>
            <Link to="/dashboard" className="btn btn-primary">
              View My Dashboard
            </Link>
            <button
              onClick={() => {
                setConfirmedBooking(null);
                setReason('');
              }}
              className="btn btn-secondary"
            >
              Book Another Appointment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper" style={{ padding: '50px 20px', background: 'var(--bg-app)' }}>
      <div className="container" style={{ maxWidth: '1000px' }}>
        <div style={{ marginBottom: '32px' }}>
          <span className="section-pill">
            <Sparkles size={14} /> Direct Specialist Booking
          </span>
          <h1 style={{ fontSize: '2.4rem', fontWeight: '800', color: 'var(--dark-navy)' }}>
            Schedule a Doctor Appointment
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginTop: '4px' }}>
            Choose your specialist, date, and preferred consultation time with instant email and SMS notifications.
          </p>
        </div>

        {error && (
          <div className="form-alert form-alert-error" style={{ marginBottom: '24px' }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div className="spinner"></div>
          </div>
        ) : (
          <form onSubmit={handleBookingSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', alignItems: 'start' }}>
            {/* LEFT COLUMN: Booking Form Fields */}
            <div className="card" style={{ padding: '32px' }}>
              {/* 1. Select Department */}
              <div className="form-group">
                <label className="form-label">1. Medical Department</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleDeptChange('All')}
                    className={`btn btn-sm ${selectedDept === 'All' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ borderRadius: 'var(--radius-full)' }}
                  >
                    All Departments
                  </button>
                  {departments.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => handleDeptChange(dept)}
                      className={`btn btn-sm ${selectedDept === dept ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ borderRadius: 'var(--radius-full)' }}
                    >
                      {dept}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Select Doctor */}
              <div className="form-group">
                <label className="form-label">2. Specialist Consultant *</label>
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="form-select"
                  required
                >
                  {filteredDoctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.doctor_name} — {doc.specialization} ({doc.qualification}) [₹{doc.consultation_fee}]
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Appointment Date */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">3. Appointment Date *</label>
                  <input
                    type="date"
                    min={todayStr}
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="form-input"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Doctor Schedule</label>
                  <div style={{ padding: '12px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius-md)', fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                    Available: <strong>{currentDoctor?.available_days || 'Mon - Fri'}</strong>
                  </div>
                </div>
              </div>

              {/* 4. Time Slots */}
              <div className="form-group">
                <label className="form-label">4. Available Time Slot *</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))', gap: '8px', marginTop: '8px' }}>
                  {availableSlots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      onClick={() => setAppointmentTime(slot)}
                      style={{
                        padding: '10px 6px',
                        borderRadius: 'var(--radius-md)',
                        fontSize: '0.85rem',
                        fontWeight: '600',
                        border: appointmentTime === slot ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                        background: appointmentTime === slot ? 'var(--primary-50)' : '#fff',
                        color: appointmentTime === slot ? 'var(--primary)' : 'var(--text-primary)',
                        cursor: 'pointer',
                        transition: 'var(--transition)'
                      }}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Reason for Appointment */}
              <div className="form-group">
                <label className="form-label">5. Reason for Consultation (Symptoms / Description)</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Chest discomfort, recurring migraine, routine health checkup..."
                  rows="3"
                  className="form-textarea"
                ></textarea>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginTop: '10px' }}
                disabled={submitting}
              >
                {submitting ? (
                  <div className="spinner" style={{ width: '22px', height: '22px', borderWidth: '2px' }}></div>
                ) : (
                  <>
                    <Calendar size={18} /> Confirm & Reserve Slot
                  </>
                )}
              </button>
            </div>

            {/* RIGHT COLUMN: Doctor Summary & Booking Card */}
            <div>
              {currentDoctor && (
                <div className="card" style={{ padding: '28px', position: 'sticky', top: '100px' }}>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', marginBottom: '16px', color: 'var(--dark-navy)' }}>
                    Doctor Information
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '18px' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'var(--primary-50)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Stethoscope size={28} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: '1.1rem', fontWeight: '700' }}>{currentDoctor.doctor_name}</h4>
                      <span className="badge badge-completed">{currentDoctor.specialization}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem', borderTop: '1px solid var(--border-light)', paddingTop: '16px', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Qualification:</span>
                      <strong>{currentDoctor.qualification}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Experience:</span>
                      <strong>{currentDoctor.experience} Years</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Consultation Fee:</span>
                      <strong style={{ fontSize: '1.1rem', color: 'var(--primary)' }}>₹{currentDoctor.consultation_fee}</strong>
                    </div>
                  </div>

                  <div style={{ background: 'var(--bg-subtle)', borderRadius: '12px', padding: '16px', fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--dark-navy)', fontWeight: '600', marginBottom: '6px' }}>
                      <Send size={15} color="var(--primary)" /> Real-Time Notifications:
                    </div>
                    <div style={{ color: 'var(--text-secondary)' }}>
                      Confirmation alerts will be sent to <strong>{user?.email}</strong> and <strong>{user?.mobile}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
