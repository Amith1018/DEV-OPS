import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  User, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Phone, 
  Mail, 
  MapPin, 
  Edit3, 
  History, 
  CalendarCheck, 
  Stethoscope,
  Trash2,
  Bell,
  ArrowRight,
  ShieldCheck,
  Plus
} from 'lucide-react';

export const UserDashboardPage = () => {
  const { user, updateProfile } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('overview'); // 'overview', 'appointments', 'history', 'profile', 'notifications'
  
  // Profile edit form state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || '',
    mobile: user?.mobile || '',
    gender: user?.gender || 'Male',
    age: user?.age || '',
    address: user?.address || ''
  });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedForCancel, setSelectedForCancel] = useState(null);

  const navigate = useNavigate();

  const fetchAppointments = async () => {
    try {
      const res = await api.get('/appointments/my');
      if (res.data.success) {
        setAppointments(res.data.appointments);
      }
    } catch (err) {
      console.error('Failed to load appointments:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserNotifications = async () => {
    try {
      const res = await api.get('/appointments/my-notifications');
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to load user notifications:', err);
    }
  };

  useEffect(() => {
    fetchAppointments();
    fetchUserNotifications();
  }, []);

  useEffect(() => {
    if (user) {
      setProfileForm({
        full_name: user.full_name || '',
        mobile: user.mobile || '',
        gender: user.gender || 'Male',
        age: user.age || '',
        address: user.address || ''
      });
    }
  }, [user]);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });

    try {
      const res = await updateProfile(profileForm);
      if (res.success) {
        setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
        setEditingProfile(false);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile.';
      setProfileMsg({ type: 'error', text: msg });
    }
  };

  const handleCancelClick = (apt) => {
    setSelectedForCancel(apt);
    setCancelModalOpen(true);
  };

  const confirmCancelAppointment = async () => {
    if (!selectedForCancel) return;
    setCancellingId(selectedForCancel.id);

    try {
      const res = await api.put(`/appointments/${selectedForCancel.id}/cancel`);
      if (res.data.success) {
        setAppointments(prev => prev.map(a => a.id === selectedForCancel.id ? { ...a, status: 'cancelled' } : a));
        setCancelModalOpen(false);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel appointment.');
    } finally {
      setCancellingId(null);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  const upcomingAppointments = appointments.filter(a => {
    return (a.appointment_date >= todayStr) && (a.status !== 'cancelled' && a.status !== 'completed');
  });

  const historyAppointments = appointments.filter(a => {
    return (a.appointment_date < todayStr) || (a.status === 'cancelled' || a.status === 'completed');
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <span className="badge badge-confirmed">Confirmed</span>;
      case 'cancelled':
        return <span className="badge badge-cancelled">Cancelled</span>;
      case 'completed':
        return <span className="badge badge-completed">Completed</span>;
      default:
        return <span className="badge badge-pending">Pending Approval</span>;
    }
  };

  return (
    <div className="page-wrapper" style={{ padding: '40px 20px', background: 'var(--bg-app)' }}>
      <div className="container">
        
        {/* Patient Profile Banner */}
        <div className="card" style={{ padding: '32px', marginBottom: '32px', background: 'linear-gradient(135deg, #ffffff 0%, var(--primary-50) 100%)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '22px',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 18px rgba(0, 102, 204, 0.25)',
                fontSize: '1.8rem',
                fontWeight: '800'
              }}>
                {user?.full_name?.charAt(0).toUpperCase() || 'P'}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <h1 style={{ fontSize: '1.9rem', fontWeight: '800', color: 'var(--dark-navy)' }}>{user?.full_name}</h1>
                  <span className="badge badge-completed">Registered Patient</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap', marginTop: '6px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Mail size={15} color="var(--primary)" /> {user?.email}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Phone size={15} color="var(--primary)" /> {user?.mobile}
                  </span>
                  <span>Age: <strong>{user?.age || 'N/A'}</strong></span>
                  <span>Gender: <strong>{user?.gender || 'N/A'}</strong></span>
                </div>
              </div>
            </div>

            <Link to="/book" className="btn btn-primary">
              <Plus size={18} /> Book New Appointment
            </Link>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-light)', marginBottom: '32px', overflowX: 'auto' }}>
          <button
            onClick={() => setActiveSection('overview')}
            style={{
              padding: '12px 18px',
              fontWeight: '700',
              fontSize: '0.94rem',
              background: 'none',
              border: 'none',
              borderBottom: activeSection === 'overview' ? '3px solid var(--primary)' : '3px solid transparent',
              color: activeSection === 'overview' ? 'var(--primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            Overview
          </button>

          <button
            onClick={() => setActiveSection('appointments')}
            style={{
              padding: '12px 18px',
              fontWeight: '700',
              fontSize: '0.94rem',
              background: 'none',
              border: 'none',
              borderBottom: activeSection === 'appointments' ? '3px solid var(--primary)' : '3px solid transparent',
              color: activeSection === 'appointments' ? 'var(--primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <CalendarCheck size={17} /> My Appointments ({upcomingAppointments.length})
          </button>

          <button
            onClick={() => setActiveSection('history')}
            style={{
              padding: '12px 18px',
              fontWeight: '700',
              fontSize: '0.94rem',
              background: 'none',
              border: 'none',
              borderBottom: activeSection === 'history' ? '3px solid var(--primary)' : '3px solid transparent',
              color: activeSection === 'history' ? 'var(--primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <History size={17} /> Appointment History ({historyAppointments.length})
          </button>

          <button
            onClick={() => setActiveSection('profile')}
            style={{
              padding: '12px 18px',
              fontWeight: '700',
              fontSize: '0.94rem',
              background: 'none',
              border: 'none',
              borderBottom: activeSection === 'profile' ? '3px solid var(--primary)' : '3px solid transparent',
              color: activeSection === 'profile' ? 'var(--primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Edit3 size={17} /> My Profile
          </button>

          <button
            onClick={() => setActiveSection('notifications')}
            style={{
              padding: '12px 18px',
              fontWeight: '700',
              fontSize: '0.94rem',
              background: 'none',
              border: 'none',
              borderBottom: activeSection === 'notifications' ? '3px solid var(--primary)' : '3px solid transparent',
              color: activeSection === 'notifications' ? 'var(--primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <Bell size={17} /> Notifications
            {notifications.length > 0 && (
              <span style={{ background: '#0077e6', color: '#fff', fontSize: '0.70rem', fontWeight: 800, padding: '1px 6px', borderRadius: '10px' }}>
                {notifications.length}
              </span>
            )}
          </button>
        </div>

        {/* SECTION 1: OVERVIEW */}
        {activeSection === 'overview' && (
          <div>
            {/* Quick Metrics from Real Data */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>Total Bookings</span>
                <h3 style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--dark-navy)', margin: '8px 0 4px' }}>
                  {appointments.length}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '600' }}>In your patient record</span>
              </div>

              <div className="card" style={{ borderLeft: '4px solid var(--success)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>Upcoming Consultations</span>
                <h3 style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--success)', margin: '8px 0 4px' }}>
                  {upcomingAppointments.length}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: '600' }}>Active schedule</span>
              </div>

              <div className="card" style={{ borderLeft: '4px solid var(--accent)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600' }}>Past / Completed</span>
                <h3 style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--dark-navy)', margin: '8px 0 4px' }}>
                  {historyAppointments.length}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600' }}>Previous medical visits</span>
              </div>
            </div>

            {/* Next upcoming appointment card */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--dark-navy)' }}>Next Upcoming Consultation</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Your next scheduled specialist appointment</p>
                </div>
                <Link to="/book" className="btn btn-outline-primary btn-sm">
                  Book Another <ArrowRight size={14} />
                </Link>
              </div>

              {upcomingAppointments.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <Calendar size={28} />
                  </div>
                  <h4>No Upcoming Appointments</h4>
                  <p>You have no scheduled appointments right now. Reserve a slot with one of our specialists.</p>
                  <Link to="/book" className="btn btn-primary" style={{ marginTop: '16px' }}>
                    <Plus size={16} /> Book Appointment Now
                  </Link>
                </div>
              ) : (
                <div style={{ background: 'var(--bg-subtle)', borderRadius: '16px', padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'var(--primary-50)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Stethoscope size={28} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <h4 style={{ fontSize: '1.2rem', fontWeight: '700' }}>{upcomingAppointments[0].doctor_name}</h4>
                        {getStatusBadge(upcomingAppointments[0].status)}
                      </div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        {upcomingAppointments[0].doctor_specialization} • ID: <strong style={{ fontFamily: 'monospace' }}>{upcomingAppointments[0].appointment_code}</strong>
                      </div>
                      <div style={{ display: 'flex', gap: '16px', marginTop: '6px', fontSize: '0.88rem', color: 'var(--primary)', fontWeight: '600' }}>
                        <span>Date: {upcomingAppointments[0].appointment_date}</span>
                        <span>Time: {upcomingAppointments[0].appointment_time}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => setActiveSection('appointments')} className="btn btn-secondary btn-sm">
                      View Details
                    </button>
                    <button onClick={() => handleCancelClick(upcomingAppointments[0])} className="btn btn-sm" style={{ background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' }}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 2: MY APPOINTMENTS */}
        {activeSection === 'appointments' && (
          <div>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
                <div className="spinner"></div>
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="card">
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <Calendar size={28} />
                  </div>
                  <h4>No Upcoming Appointments</h4>
                  <p>You have no scheduled appointments. Select a specialist to book your next consultation.</p>
                  <Link to="/book" className="btn btn-primary" style={{ marginTop: '16px' }}>
                    <Plus size={16} /> Book Appointment
                  </Link>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '22px' }}>
                {upcomingAppointments.map((apt) => (
                  <div key={apt.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary)', fontFamily: 'monospace' }}>
                        {apt.appointment_code}
                      </span>
                      {getStatusBadge(apt.status)}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--primary-50)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Stethoscope size={24} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--dark-navy)' }}>{apt.doctor_name}</h4>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{apt.doctor_specialization}</span>
                      </div>
                    </div>

                    <div style={{ background: 'var(--bg-subtle)', borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.88rem', marginBottom: '18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Calendar size={15} color="var(--primary)" />
                        <span>Date: <strong>{apt.appointment_date}</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={15} color="var(--primary)" />
                        <span>Time Slot: <strong>{apt.appointment_time}</strong></span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginTop: '4px' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Reason:</span>
                        <span style={{ color: 'var(--text-primary)', fontStyle: 'italic' }}>{apt.reason}</span>
                      </div>
                    </div>

                    <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '14px', borderTop: '1px solid var(--border-light)' }}>
                      <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                        Fee: <strong>₹{apt.consultation_fee}</strong>
                      </span>
                      <button
                        onClick={() => handleCancelClick(apt)}
                        className="btn btn-secondary btn-sm"
                        style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
                      >
                        <Trash2 size={14} /> Cancel Booking
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SECTION 3: APPOINTMENT HISTORY */}
        {activeSection === 'history' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '18px', color: 'var(--dark-navy)' }}>
              Past Consultation Records
            </h3>

            {historyAppointments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <History size={28} />
                </div>
                <h4>No Past Records</h4>
                <p>Completed and past consultations will be logged in this history view.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Appointment ID</th>
                      <th>Specialist Doctor</th>
                      <th>Department</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Reason</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyAppointments.map((apt) => (
                      <tr key={apt.id}>
                        <td><strong style={{ fontFamily: 'monospace', color: 'var(--primary)' }}>{apt.appointment_code}</strong></td>
                        <td>{apt.doctor_name}</td>
                        <td>{apt.doctor_specialization}</td>
                        <td>{apt.appointment_date}</td>
                        <td>{apt.appointment_time}</td>
                        <td style={{ maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{apt.reason}</td>
                        <td>{getStatusBadge(apt.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SECTION 4: MY PROFILE */}
        {activeSection === 'profile' && (
          <div className="card" style={{ maxWidth: '720px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: '800', color: 'var(--dark-navy)' }}>Patient Contact & Profile</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Keep your contact info current to receive SMS & Gmail alerts</p>
              </div>
              {!editingProfile && (
                <button onClick={() => setEditingProfile(true)} className="btn btn-outline-primary btn-sm">
                  <Edit3 size={15} /> Edit Profile
                </button>
              )}
            </div>

            {profileMsg.text && (
              <div className={`form-alert ${profileMsg.type === 'success' ? 'form-alert-success' : 'form-alert-error'}`}>
                {profileMsg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                <span>{profileMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleProfileUpdate}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  className="form-input"
                  disabled={!editingProfile}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email Address (Registered Account)</label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    className="form-input"
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile Number (SMS)</label>
                  <input
                    type="tel"
                    value={profileForm.mobile}
                    onChange={(e) => setProfileForm({ ...profileForm, mobile: e.target.value })}
                    className="form-input"
                    disabled={!editingProfile}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    value={profileForm.gender}
                    onChange={(e) => setProfileForm({ ...profileForm, gender: e.target.value })}
                    className="form-select"
                    disabled={!editingProfile}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Age</label>
                  <input
                    type="number"
                    value={profileForm.age}
                    onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
                    className="form-input"
                    disabled={!editingProfile}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Residential Address</label>
                <textarea
                  value={profileForm.address}
                  onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                  rows="3"
                  className="form-textarea"
                  disabled={!editingProfile}
                ></textarea>
              </div>

              {editingProfile && (
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
                  <button type="button" onClick={() => setEditingProfile(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Profile Changes
                  </button>
                </div>
              )}
            </form>
          </div>
        )}

        {/* SECTION 5: NOTIFICATIONS */}
        {activeSection === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '820px' }}>
            <div className="card">
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '8px', color: 'var(--dark-navy)' }}>
                Notifications & Clinical Status Updates
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.90rem', marginBottom: '20px' }}>
                Real-time activity logs for your appointments, status approvals, and communication channels.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', background: '#f0f9ff', borderRadius: '12px', border: '1px solid #bae6fd' }}>
                  <Mail size={22} color="#0077e6" />
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '0.90rem', color: '#0369a1' }}>Gmail Email Delivery</div>
                    <div style={{ fontSize: '0.80rem', color: '#64748b' }}>To: <strong>{user?.email}</strong></div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', background: '#f5f3ff', borderRadius: '12px', border: '1px solid #ddd6fe' }}>
                  <Phone size={22} color="#6366f1" />
                  <div>
                    <div style={{ fontWeight: '700', fontSize: '0.90rem', color: '#4338ca' }}>AWS SNS SMS Delivery</div>
                    <div style={{ fontSize: '0.80rem', color: '#64748b' }}>To: <strong>{user?.mobile}</strong></div>
                  </div>
                </div>
              </div>

              <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#071224', marginBottom: '14px' }}>
                Recent Appointment Notifications ({notifications.length})
              </h4>

              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '36px 20px', color: '#94a3b8', background: '#f8fafc', borderRadius: '10px' }}>
                  <Bell size={32} style={{ opacity: 0.4, marginBottom: '8px' }} />
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>No appointment notifications yet. Your booking alerts will appear here.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      style={{
                        padding: '14px 18px',
                        borderRadius: '10px',
                        border: '1px solid #e2e8f0',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '14px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          background: notif.notification_type === 'cancellation' ? '#fee2e2' : '#e0f2fe',
                          color: notif.notification_type === 'cancellation' ? '#ef4444' : '#0077e6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {notif.notification_type === 'cancellation' ? <AlertCircle size={18} /> : <CalendarCheck size={18} />}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.90rem', color: '#071224' }}>
                            {notif.title}
                          </div>
                          <div style={{ fontSize: '0.80rem', color: '#64748b' }}>
                            {notif.message}
                          </div>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.75rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                        {notif.time_ago || notif.created_at}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* CANCEL APPOINTMENT CONFIRMATION MODAL */}
      {cancelModalOpen && selectedForCancel && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--dark-navy)' }}>Cancel Appointment?</h3>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Are you sure you want to cancel your appointment with <strong>{selectedForCancel.doctor_name}</strong> on <strong>{selectedForCancel.appointment_date}</strong> at <strong>{selectedForCancel.appointment_time}</strong>?
              </p>
              <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '12px', fontSize: '0.85rem', color: '#b91c1c' }}>
                A cancellation confirmation will be sent to your email and registered mobile number.
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setCancelModalOpen(false)} className="btn btn-secondary">
                Keep Appointment
              </button>
              <button 
                onClick={confirmCancelAppointment} 
                className="btn btn-danger"
                disabled={cancellingId === selectedForCancel.id}
              >
                {cancellingId === selectedForCancel.id ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
