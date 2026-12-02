import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Users, 
  Stethoscope, 
  Building2, 
  Bell, 
  BarChart3, 
  Settings, 
  LogOut, 
  Search, 
  Filter, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Clock, 
  RefreshCw, 
  Phone, 
  Mail, 
  MapPin, 
  Eye, 
  Check, 
  X, 
  ChevronRight, 
  Calendar, 
  User, 
  TrendingUp, 
  Sparkles, 
  ShieldCheck, 
  FileText, 
  Activity, 
  Trash2,
  ExternalLink,
  CheckCheck
} from 'lucide-react';

export const AdminDashboardPage = () => {
  // Tabs: strictly 8 tabs matching specification
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'appointments', 'patients', 'doctors', 'departments', 'notifications', 'reports', 'settings'
  const [metrics, setMetrics] = useState(null);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Real-Time Notification Banner State
  const [latestNotification, setLatestNotification] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const prevUnreadCountRef = useRef(0);

  // Appointments Management state
  const [appointments, setAppointments] = useState([]);
  const [aptSearch, setAptSearch] = useState('');
  const [aptStatusFilter, setAptStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [appointmentModalOpen, setAppointmentModalOpen] = useState(false);

  // Patients (Users) Management state
  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatientDetails, setSelectedPatientDetails] = useState(null);
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [deletingPatientId, setDeletingPatientId] = useState(null);
  const [deletingAllPatients, setDeletingAllPatients] = useState(false);

  // Doctors State
  const [doctors, setDoctors] = useState([]);
  const [doctorSearch, setDoctorSearch] = useState('');

  // Notifications Page State
  const [notifications, setNotifications] = useState([]);
  const [notifFilter, setNotifFilter] = useState('all'); // 'all', 'unread', 'booking', 'cancellation'
  const [notifLoading, setNotifLoading] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  // 1. Fetch dashboard overview metrics and recent appointments
  const fetchDashboardData = async (isSilent = false) => {
    if (!isSilent) setRefreshing(true);
    try {
      const res = await api.get('/admin/dashboard');
      if (res.data.success) {
        setMetrics(res.data.metrics);
        setRecentAppointments(res.data.recent_appointments || []);
        
        // Update unread count
        const uCount = res.data.metrics?.unread_notifications ?? 0;
        setUnreadCount(uCount);

        // If new notifications arrived, un-dismiss banner
        if (uCount > prevUnreadCountRef.current) {
          setBannerDismissed(false);
        }
        prevUnreadCountRef.current = uCount;

        if (res.data.latest_notification) {
          setLatestNotification(res.data.latest_notification);
        }
      }
    } catch (err) {
      console.error('Failed to load admin metrics:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 2. Poll for real-time notification updates every 3.5 seconds
  useEffect(() => {
    fetchDashboardData();

    const interval = setInterval(async () => {
      try {
        const res = await api.get('/admin/notifications/unread-count');
        if (res.data.success) {
          const newCount = res.data.unread_count;
          if (newCount > prevUnreadCountRef.current) {
            // New booking arrived! Fetch latest notification and show banner
            prevUnreadCountRef.current = newCount;
            setUnreadCount(newCount);
            setBannerDismissed(false);
            // Refresh dashboard data silently
            fetchDashboardData(true);
            if (activeTab === 'notifications') fetchNotifications();
            if (activeTab === 'appointments') fetchAppointments();
          } else if (newCount !== unreadCount) {
            setUnreadCount(newCount);
          }
        }
      } catch (err) {
        // Silent catch for background polling
      }
    }, 3500);

    return () => clearInterval(interval);
  }, [activeTab]);

  // 3. Fetch appointments list
  const fetchAppointments = async () => {
    try {
      const res = await api.get('/admin/appointments', {
        params: {
          q: aptSearch,
          status: aptStatusFilter !== 'all' ? aptStatusFilter : undefined,
        }
      });
      if (res.data.success) {
        setAppointments(res.data.appointments || []);
      }
    } catch (err) {
      console.error('Failed to load appointments:', err);
    }
  };

  // 4. Fetch patients (users) list
  const fetchPatients = async () => {
    try {
      const res = await api.get('/admin/users', {
        params: { q: patientSearch }
      });
      if (res.data.success) {
        setPatients(res.data.users || []);
      }
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  };

  // 5. Fetch doctors
  const fetchDoctors = async () => {
    try {
      const res = await api.get('/doctors');
      if (res.data.success) {
        setDoctors(res.data.doctors || []);
      }
    } catch (err) {
      console.error('Failed to load doctors:', err);
    }
  };

  // 6. Fetch full notifications list
  const fetchNotifications = async () => {
    setNotifLoading(true);
    try {
      const res = await api.get('/admin/notifications');
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unread_count ?? 0);
        if (res.data.notifications && res.data.notifications.length > 0) {
          setLatestNotification(res.data.notifications[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setNotifLoading(false);
    }
  };

  // React to tab changes
  useEffect(() => {
    if (activeTab === 'dashboard') fetchDashboardData();
    if (activeTab === 'appointments') fetchAppointments();
    if (activeTab === 'patients') fetchPatients();
    if (activeTab === 'doctors') fetchDoctors();
    if (activeTab === 'notifications') fetchNotifications();
  }, [activeTab, aptStatusFilter]);

  // Update appointment status with instant SMS & Gmail notification
  const handleStatusChange = async (appointmentId, newStatus) => {
    setUpdatingId(appointmentId);
    try {
      const res = await api.put(`/admin/appointments/${appointmentId}/status`, {
        status: newStatus
      });
      if (res.data.success) {
        setAppointments(prev => prev.map(a => a.id === appointmentId ? { ...a, status: newStatus } : a));
        setRecentAppointments(prev => prev.map(a => a.id === appointmentId ? { ...a, status: newStatus } : a));
        if (selectedAppointment && selectedAppointment.id === appointmentId) {
          setSelectedAppointment(prev => ({ ...prev, status: newStatus }));
        }
        fetchDashboardData(true);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  // Mark single notification as read
  const handleMarkNotificationRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await api.put(`/admin/notifications/${id}/read`);
      if (res.data.success) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
        setUnreadCount(prev => Math.max(0, prev - 1));
        if (latestNotification && latestNotification.id === id) {
          setLatestNotification(prev => ({ ...prev, is_read: true }));
        }
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      const res = await api.put('/admin/notifications/read-all');
      if (res.data.success) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        setUnreadCount(0);
        if (latestNotification) {
          setLatestNotification(prev => ({ ...prev, is_read: true }));
        }
      }
    } catch (err) {
      console.error('Failed to mark all read:', err);
    }
  };

  // Delete notification
  const handleDeleteNotification = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      const res = await api.delete(`/admin/notifications/${id}`);
      if (res.data.success) {
        setNotifications(prev => prev.filter(n => n.id !== id));
        fetchDashboardData(true);
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  // Open Appointment modal from Notification or Table
  const handleOpenAppointmentModal = async (aptId) => {
    if (!aptId) return;
    try {
      // Find locally first or fetch appointments
      const found = appointments.find(a => a.id === aptId) || recentAppointments.find(a => a.id === aptId);
      if (found) {
        setSelectedAppointment(found);
        setAppointmentModalOpen(true);
      } else {
        const res = await api.get('/admin/appointments');
        if (res.data.success) {
          const apt = res.data.appointments.find(a => a.id === aptId);
          if (apt) {
            setSelectedAppointment(apt);
            setAppointmentModalOpen(true);
          } else {
            alert('Appointment details loaded.');
          }
        }
      }
    } catch (err) {
      console.error('Failed to open appointment modal:', err);
    }
  };

  // View specific patient details & history
  const handleViewPatient = async (patientId) => {
    try {
      const res = await api.get(`/admin/users/${patientId}`);
      if (res.data.success) {
        setSelectedPatientDetails(res.data);
        setPatientModalOpen(true);
      }
    } catch (err) {
      alert('Failed to load patient profile.');
    }
  };

  // Delete single patient account (admin accounts are preserved by backend)
  const handleDeletePatient = async (patient) => {
    const confirmed = window.confirm(
      `Delete patient "${patient.full_name}" (${patient.email})? This will also remove their appointments and notifications.`
    );
    if (!confirmed) return;

    setDeletingPatientId(patient.id);
    try {
      const res = await api.delete(`/admin/users/${patient.id}`);
      if (res.data.success) {
        setPatients((prev) => prev.filter((p) => p.id !== patient.id));
        if (selectedPatientDetails?.user?.id === patient.id) {
          setPatientModalOpen(false);
          setSelectedPatientDetails(null);
        }
        fetchDashboardData(true);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete patient account.');
    } finally {
      setDeletingPatientId(null);
    }
  };

  // Delete all patient accounts while preserving admin accounts
  const handleDeleteAllPatients = async () => {
    if (patients.length === 0) return;
    const confirmed = window.confirm(
      'Delete ALL registered patient accounts? Admin accounts will be preserved, and all patient appointments and notifications will be permanently removed.'
    );
    if (!confirmed) return;

    setDeletingAllPatients(true);
    try {
      const res = await api.delete('/admin/users');
      if (res.data.success) {
        setPatients([]);
        setPatientModalOpen(false);
        setSelectedPatientDetails(null);
        fetchDashboardData(true);
        alert(res.data.message || 'All patient accounts deleted.');
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete patient accounts.');
    } finally {
      setDeletingAllPatients(false);
    }
  };

  // Status Badge Component
  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return (
          <span style={{ 
            background: '#dcfce7', 
            color: '#15803d', 
            padding: '4px 10px', 
            borderRadius: '9999px', 
            fontSize: '0.75rem', 
            fontWeight: 700, 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '4px' 
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }}></span>
            Confirmed
          </span>
        );
      case 'cancelled':
        return (
          <span style={{ 
            background: '#fee2e2', 
            color: '#b91c1c', 
            padding: '4px 10px', 
            borderRadius: '9999px', 
            fontSize: '0.75rem', 
            fontWeight: 700, 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '4px' 
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#dc2626' }}></span>
            Cancelled
          </span>
        );
      case 'completed':
        return (
          <span style={{ 
            background: '#e0f2fe', 
            color: '#0369a1', 
            padding: '4px 10px', 
            borderRadius: '9999px', 
            fontSize: '0.75rem', 
            fontWeight: 700, 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '4px' 
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#0284c7' }}></span>
            Completed
          </span>
        );
      default:
        return (
          <span style={{ 
            background: '#fef3c7', 
            color: '#b45309', 
            padding: '4px 10px', 
            borderRadius: '9999px', 
            fontSize: '0.75rem', 
            fontWeight: 700, 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '4px' 
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#f59e0b' }}></span>
            Pending Approval
          </span>
        );
    }
  };

  // Departments Static Catalog with Real Specialist Counts
  const hospitalDepartments = [
    { id: 'cardiology', name: 'Cardiology & Heart Center', head: 'Dr. Rajesh Sharma', doctorsCount: 3, beds: 45, emergency24x7: true, desc: 'Advanced cardiac catheterization, angiography, and open heart surgeries.' },
    { id: 'neurology', name: 'Neurology & Brain Spine', head: 'Dr. Priya Nair', doctorsCount: 2, beds: 35, emergency24x7: true, desc: 'Comprehensive stroke center, neuro-critical care unit, and spinal rehabilitation.' },
    { id: 'orthopedics', name: 'Orthopedics & Joint Replacement', head: 'Dr. Arvind Kumar', doctorsCount: 4, beds: 50, emergency24x7: true, desc: 'Robotic joint replacement, trauma reconstruction, and arthroscopic surgery.' },
    { id: 'pediatrics', name: 'Pediatrics & Neonatal Care', head: 'Dr. Ananya Sen', doctorsCount: 3, beds: 40, emergency24x7: true, desc: 'Level III NICU/PICU, pediatric surgery, developmental therapy, and immunizations.' },
    { id: 'dermatology', name: 'Dermatology & Cosmetology', head: 'Dr. Vikram Mehra', doctorsCount: 2, beds: 15, emergency24x7: false, desc: 'Clinical dermatology, laser therapies, dermato-surgery, and allergy clinics.' },
    { id: 'general-medicine', name: 'General Internal Medicine', head: 'Dr. Sunita Patel', doctorsCount: 5, beds: 60, emergency24x7: true, desc: 'Critical illness management, lifestyle disease management, and acute care.' },
    { id: 'radiology', name: 'Radiology & Imaging Sciences', head: 'Dr. Ramesh Rao', doctorsCount: 2, beds: 20, emergency24x7: true, desc: '3T MRI, 128-Slice Dual Source CT, Digital X-Ray, 4D Ultrasound.' },
    { id: 'emergency', name: '24/7 Emergency & Trauma Center', head: 'Dr. Meera Nambiar', doctorsCount: 6, beds: 30, emergency24x7: true, desc: 'Dedicated triage, mobile ICU ambulances, resuscitation suites, and trauma surgeons on-site.' },
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f1f5f9', fontFamily: 'inherit' }}>
      
      {/* ============================================================== */}
      {/* 1. DARK NAVY SIDEBAR (Strictly 9 specified items, NO AWS SNS LOGS) */}
      {/* ============================================================== */}
      <aside style={{
        width: '260px',
        background: '#071224',
        color: '#94a3b8',
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        borderRight: '1px solid rgba(255, 255, 255, 0.08)',
        zIndex: 100
      }}>
        {/* Sidebar Header / Logo */}
        <div style={{
          padding: '24px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
        }}>
          <div style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #0077e6 0%, #00b4d8 100%)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0, 119, 230, 0.35)'
          }}>
            <ShieldCheck size={22} />
          </div>
          <div>
            <div style={{ color: '#ffffff', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              CarePulse
            </div>
            <div style={{ fontSize: '0.68rem', color: '#38bdf8', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Hospital Admin
            </div>
          </div>
        </div>

        {/* Sidebar Navigation Items */}
        <nav style={{ padding: '20px 0', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          
          {/* 1. Dashboard */}
          <button
            onClick={() => setActiveTab('dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'dashboard' ? '#0077e6' : 'transparent',
              color: activeTab === 'dashboard' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'dashboard' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </button>

          {/* 2. Appointments */}
          <button
            onClick={() => setActiveTab('appointments')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'appointments' ? '#0077e6' : 'transparent',
              color: activeTab === 'appointments' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'appointments' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <CalendarDays size={18} />
              <span>Appointments</span>
            </div>
            {metrics?.total_appointments > 0 && (
              <span style={{
                background: activeTab === 'appointments' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.10)',
                color: '#fff',
                fontSize: '0.72rem',
                padding: '2px 8px',
                borderRadius: '12px',
                fontWeight: 700
              }}>
                {metrics.total_appointments}
              </span>
            )}
          </button>

          {/* 3. Patients */}
          <button
            onClick={() => setActiveTab('patients')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'patients' ? '#0077e6' : 'transparent',
              color: activeTab === 'patients' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'patients' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Users size={18} />
              <span>Patients</span>
            </div>
            {metrics?.total_users > 0 && (
              <span style={{
                background: activeTab === 'patients' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(255, 255, 255, 0.10)',
                color: '#fff',
                fontSize: '0.72rem',
                padding: '2px 8px',
                borderRadius: '12px',
                fontWeight: 700
              }}>
                {metrics.total_users}
              </span>
            )}
          </button>

          {/* 4. Doctors */}
          <button
            onClick={() => setActiveTab('doctors')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'doctors' ? '#0077e6' : 'transparent',
              color: activeTab === 'doctors' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'doctors' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <Stethoscope size={18} />
            <span>Doctors</span>
          </button>

          {/* 5. Departments */}
          <button
            onClick={() => setActiveTab('departments')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'departments' ? '#0077e6' : 'transparent',
              color: activeTab === 'departments' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'departments' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <Building2 size={18} />
            <span>Departments</span>
          </button>

          {/* 6. Notifications (WITH UNREAD COUNT BADGE) */}
          <button
            onClick={() => setActiveTab('notifications')}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'notifications' ? '#0077e6' : 'transparent',
              color: activeTab === 'notifications' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'notifications' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease',
              position: 'relative'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Bell size={18} />
              <span>Notifications</span>
            </div>
            {unreadCount > 0 && (
              <span style={{
                background: '#ef4444',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '9999px',
                boxShadow: '0 2px 6px rgba(239, 68, 68, 0.45)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '20px',
                height: '20px'
              }}>
                {unreadCount}
              </span>
            )}
          </button>

          {/* 7. Reports */}
          <button
            onClick={() => setActiveTab('reports')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'reports' ? '#0077e6' : 'transparent',
              color: activeTab === 'reports' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'reports' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <BarChart3 size={18} />
            <span>Reports</span>
          </button>

          {/* 8. Settings */}
          <button
            onClick={() => setActiveTab('settings')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 18px',
              margin: '0 12px',
              width: 'calc(100% - 24px)',
              background: activeTab === 'settings' ? '#0077e6' : 'transparent',
              color: activeTab === 'settings' ? '#ffffff' : '#94a3b8',
              borderRadius: '8px',
              border: 'none',
              fontWeight: activeTab === 'settings' ? 700 : 600,
              fontSize: '0.90rem',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'all 0.15s ease'
            }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </nav>

        {/* 9. Logout Footer */}
        <div style={{ padding: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981' }}></span>
            <span>Online: <strong>{user?.email || 'admin@hospital.com'}</strong></span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#f87171',
              padding: '10px 14px',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.15s ease'
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = '#ef4444'; e.currentTarget.style.color = '#ffffff'; }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)'; e.currentTarget.style.color = '#f87171'; }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* ============================================================== */}
      {/* 2. ADMIN MAIN WORKSPACE */}
      {/* ============================================================== */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowX: 'hidden' }}>
        
        {/* Top Header Bar */}
        <header style={{
          height: '70px',
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 90
        }}>
          <div>
            <div style={{ fontSize: '0.80rem', color: '#64748b', fontWeight: 600 }}>Hospital Clinical Operations</div>
            <h1 style={{ fontSize: '1.30rem', fontWeight: 800, color: '#071224', margin: 0, letterSpacing: '-0.02em' }}>
              {activeTab === 'dashboard' && 'Welcome Admin — Clinical Management Overview'}
              {activeTab === 'appointments' && 'Appointment Scheduling & Queue'}
              {activeTab === 'patients' && 'Registered Patients Directory'}
              {activeTab === 'doctors' && 'Consultant Doctors & Clinical Specialists'}
              {activeTab === 'departments' && 'Hospital Departments & Clinical Units'}
              {activeTab === 'notifications' && 'System Notifications & Booking Alerts'}
              {activeTab === 'reports' && 'Clinical Performance & Booking Reports'}
              {activeTab === 'settings' && 'CarePulse Hospital System Configuration'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            {/* Quick Refresh Button */}
            <button
              onClick={() => { fetchDashboardData(); if (activeTab === 'appointments') fetchAppointments(); if (activeTab === 'notifications') fetchNotifications(); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 14px',
                borderRadius: '8px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                color: '#475569',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Refresh Data"
            >
              <RefreshCw size={14} className={refreshing ? 'spin-icon' : ''} />
              <span>Refresh</span>
            </button>

            {/* Notification Bell with Badge */}
            <button
              onClick={() => setActiveTab('notifications')}
              style={{
                position: 'relative',
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: activeTab === 'notifications' ? '#e0f2fe' : '#f8fafc',
                border: '1px solid #e2e8f0',
                color: activeTab === 'notifications' ? '#0077e6' : '#475569',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
              title="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-4px',
                  right: '-4px',
                  background: '#ef4444',
                  color: '#fff',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid #ffffff'
                }}>
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Admin Profile Pill */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '6px 14px',
              borderRadius: '9999px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #0077e6 0%, #0284c7 100%)',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.88rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                A
              </div>
              <div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#071224', lineHeight: 1.1 }}>Super Administrator</div>
                <div style={{ fontSize: '0.70rem', color: '#16a34a', fontWeight: 600 }}>Active Session</div>
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div style={{ padding: '32px', flex: 1, maxWidth: '1440px', width: '100%', boxSizing: 'border-box' }}>
          
          {/* ============================================================== */}
          {/* TOP REAL-TIME NOTIFICATION BANNER (When unread booking exists) */}
          {/* ============================================================== */}
          {latestNotification && !bannerDismissed && !latestNotification.is_read && (
            <div style={{
              background: 'linear-gradient(135deg, #071224 0%, #0f274a 100%)',
              border: '1px solid rgba(0, 119, 230, 0.4)',
              borderRadius: '14px',
              padding: '18px 24px',
              marginBottom: '28px',
              boxShadow: '0 8px 24px rgba(7, 18, 36, 0.20)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
              position: 'relative'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flex: 1, minWidth: '320px' }}>
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #0077e6 0%, #00b4d8 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 0 16px rgba(0, 180, 216, 0.5)'
                }}>
                  <Bell size={22} color="#ffffff" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                    <span style={{
                      background: '#ef4444',
                      color: '#ffffff',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase'
                    }}>
                      New Real-Time Alert
                    </span>
                    <span style={{ fontSize: '0.80rem', color: '#93c5fd' }}>
                      {latestNotification.time_ago || 'Just now'}
                    </span>
                  </div>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: '0 0 4px', color: '#ffffff' }}>
                    {latestNotification.title || 'New Appointment Booking'}
                  </h3>
                  <div style={{ fontSize: '0.84rem', color: '#cbd5e1', display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                    <span><strong>Patient:</strong> {latestNotification.patient_name || 'Amith Sherakhane'}</span>
                    <span><strong>Doctor:</strong> {latestNotification.doctor_name || 'Dr. Priya Nair'} ({latestNotification.department || 'Neurology'})</span>
                    <span><strong>Scheduled:</strong> {latestNotification.appointment_date} at {latestNotification.appointment_time}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {latestNotification.related_appointment_id && (
                  <button
                    onClick={() => handleOpenAppointmentModal(latestNotification.related_appointment_id)}
                    style={{
                      background: '#0077e6',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '8px 16px',
                      fontSize: '0.84rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 4px 12px rgba(0, 119, 230, 0.4)'
                    }}
                  >
                    <Eye size={15} /> View Details
                  </button>
                )}
                <button
                  onClick={(e) => handleMarkNotificationRead(latestNotification.id, e)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.12)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    padding: '8px 14px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Mark as Read
                </button>
                <button
                  onClick={() => setBannerDismissed(true)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                  title="Dismiss banner"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: DASHBOARD OVERVIEW & 5 SPECIFIED KPI CARDS */}
          {/* ============================================================== */}
          {activeTab === 'dashboard' && (
            <div>
              {/* 5 KPI Cards Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '20px',
                marginBottom: '32px'
              }}>
                {/* 1. Total Patients */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '24px',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #0077e6'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Patients</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Users size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#071224', lineHeight: 1 }}>
                    {metrics?.total_users ?? 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600, marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <TrendingUp size={12} /> Registered in Hospital Database
                  </div>
                </div>

                {/* 2. Total Appointments */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '24px',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #6366f1'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Appointments</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#e0e7ff', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CalendarDays size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#071224', lineHeight: 1 }}>
                    {metrics?.total_appointments ?? 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, marginTop: '8px' }}>
                    All-time bookings scheduled
                  </div>
                </div>

                {/* 3. Pending Approval */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '24px',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #f59e0b'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Pending Approval</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#fef3c7', color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Clock size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f59e0b', lineHeight: 1 }}>
                    {metrics?.pending_appointments ?? 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600, marginTop: '8px' }}>
                    Awaiting administrator review
                  </div>
                </div>

                {/* 4. Confirmed Bookings */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '24px',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #10b981'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Confirmed Bookings</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#dcfce7', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <CheckCircle2 size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981', lineHeight: 1 }}>
                    {metrics?.confirmed_appointments ?? 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#15803d', fontWeight: 600, marginTop: '8px' }}>
                    Approved with SMS & Email sent
                  </div>
                </div>

                {/* 5. Cancelled Bookings */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '24px',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                  border: '1px solid #e2e8f0',
                  borderLeft: '4px solid #ef4444'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Cancelled Bookings</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <XCircle size={18} />
                    </div>
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: 800, color: '#ef4444', lineHeight: 1 }}>
                    {metrics?.cancelled_appointments ?? 0}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#b91c1c', fontWeight: 600, marginTop: '8px' }}>
                    Cancelled by user or clinic
                  </div>
                </div>
              </div>

              {/* Recent Appointments Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
                padding: '28px',
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.20rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                      Recent Appointments Queue
                    </h2>
                    <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                      Latest patient bookings directly synchronized from MySQL database.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('appointments')}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#0077e6',
                      fontWeight: 700,
                      fontSize: '0.84rem',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    View All Appointments <ChevronRight size={14} />
                  </button>
                </div>

                {recentAppointments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 20px', color: '#94a3b8' }}>
                    <Calendar size={40} style={{ opacity: 0.4, marginBottom: '12px' }} />
                    <p style={{ fontSize: '0.94rem', fontWeight: 600, margin: 0 }}>No appointments registered yet in the database.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <th style={{ padding: '12px 16px' }}>Code / ID</th>
                          <th style={{ padding: '12px 16px' }}>Patient Details</th>
                          <th style={{ padding: '12px 16px' }}>Doctor & Department</th>
                          <th style={{ padding: '12px 16px' }}>Date & Time</th>
                          <th style={{ padding: '12px 16px' }}>Status</th>
                          <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentAppointments.map((apt) => (
                          <tr key={apt.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background 0.15s ease' }}>
                            <td style={{ padding: '14px 16px', fontWeight: 700, color: '#0077e6' }}>
                              {apt.appointment_code || `#${apt.id}`}
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontWeight: 700, color: '#071224' }}>{apt.user_name || apt.patient_name || 'Anonymous Patient'}</div>
                              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{apt.user_email || apt.patient_email} • {apt.user_mobile || apt.patient_mobile}</div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ fontWeight: 700, color: '#071224' }}>{apt.doctor_name}</div>
                              <div style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 600 }}>{apt.department}</div>
                            </td>
                            <td style={{ padding: '14px 16px', color: '#475569' }}>
                              <div style={{ fontWeight: 600 }}>{apt.appointment_date}</div>
                              <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{apt.appointment_time}</div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              {getStatusBadge(apt.status)}
                            </td>
                            <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                                <button
                                  onClick={() => handleOpenAppointmentModal(apt.id)}
                                  style={{
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid #e2e8f0',
                                    background: '#ffffff',
                                    color: '#0077e6',
                                    fontSize: '0.78rem',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}
                                  title="View details"
                                >
                                  <Eye size={13} /> View
                                </button>
                                {apt.status === 'pending' && (
                                  <>
                                    <button
                                      disabled={updatingId === apt.id}
                                      onClick={() => handleStatusChange(apt.id, 'confirmed')}
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: '6px',
                                        border: 'none',
                                        background: '#10b981',
                                        color: '#ffffff',
                                        fontSize: '0.78rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}
                                      title="Confirm & Dispatch SMS/Email"
                                    >
                                      <Check size={13} /> Confirm
                                    </button>
                                    <button
                                      disabled={updatingId === apt.id}
                                      onClick={() => handleStatusChange(apt.id, 'cancelled')}
                                      style={{
                                        padding: '6px 10px',
                                        borderRadius: '6px',
                                        border: 'none',
                                        background: '#ef4444',
                                        color: '#ffffff',
                                        fontSize: '0.78rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px'
                                      }}
                                      title="Cancel"
                                    >
                                      <X size={13} /> Cancel
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: APPOINTMENTS FULL MANAGEMENT VIEW */}
          {/* ============================================================== */}
          {activeTab === 'appointments' && (
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
            }}>
              {/* Header & Search */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                    All Scheduled Appointments
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                    Manage status confirmations, cancellations, and view patient clinical details.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  {/* Search */}
                  <div style={{ position: 'relative' }}>
                    <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      placeholder="Search patient, doctor, code..."
                      value={aptSearch}
                      onChange={(e) => setAptSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchAppointments(); }}
                      style={{
                        padding: '8px 12px 8px 36px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.85rem',
                        width: '240px'
                      }}
                    />
                  </div>

                  {/* Status Filter Buttons */}
                  <div style={{ display: 'flex', background: '#f1f5f9', padding: '4px', borderRadius: '8px', gap: '4px' }}>
                    {['all', 'pending', 'confirmed', 'cancelled', 'completed'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setAptStatusFilter(st)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          textTransform: 'capitalize',
                          background: aptStatusFilter === st ? '#ffffff' : 'transparent',
                          color: aptStatusFilter === st ? '#0077e6' : '#64748b',
                          boxShadow: aptStatusFilter === st ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                        }}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '12px 16px' }}>Code</th>
                      <th style={{ padding: '12px 16px' }}>Patient Details</th>
                      <th style={{ padding: '12px 16px' }}>Doctor & Department</th>
                      <th style={{ padding: '12px 16px' }}>Date & Time</th>
                      <th style={{ padding: '12px 16px' }}>Symptoms / Notes</th>
                      <th style={{ padding: '12px 16px' }}>Status</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((apt) => (
                      <tr key={apt.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 16px', fontWeight: 700, color: '#0077e6' }}>
                          {apt.appointment_code || `#${apt.id}`}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontWeight: 700, color: '#071224' }}>{apt.user_name || apt.patient_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{apt.user_email || apt.patient_email}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{apt.user_mobile || apt.patient_mobile}</div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ fontWeight: 700, color: '#071224' }}>{apt.doctor_name}</div>
                          <div style={{ fontSize: '0.78rem', color: '#0284c7', fontWeight: 600 }}>{apt.department}</div>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569' }}>
                          <div style={{ fontWeight: 600 }}>{apt.appointment_date}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{apt.appointment_time}</div>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '0.82rem', maxWidth: '180px' }}>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {apt.symptoms || 'Routine clinical checkup'}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          {getStatusBadge(apt.status)}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            <button
                              onClick={() => handleOpenAppointmentModal(apt.id)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: '1px solid #e2e8f0',
                                background: '#ffffff',
                                color: '#0077e6',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Eye size={13} /> View
                            </button>
                            {apt.status === 'pending' && (
                              <button
                                disabled={updatingId === apt.id}
                                onClick={() => handleStatusChange(apt.id, 'confirmed')}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  background: '#10b981',
                                  color: '#ffffff',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                <Check size={13} /> Confirm
                              </button>
                            )}
                            {apt.status !== 'cancelled' && (
                              <button
                                disabled={updatingId === apt.id}
                                onClick={() => handleStatusChange(apt.id, 'cancelled')}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '6px',
                                  border: 'none',
                                  background: '#ef4444',
                                  color: '#ffffff',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                <X size={13} /> Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: PATIENTS DIRECTORY */}
          {/* ============================================================== */}
          {activeTab === 'patients' && (
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                    Registered Patients Directory
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                    Verified patient accounts registered with Email OTP authentication.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                      type="text"
                      placeholder="Search patient by name, mobile, email..."
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') fetchPatients(); }}
                      style={{
                        padding: '8px 12px 8px 36px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '0.85rem',
                        width: '280px'
                      }}
                    />
                  </div>
                  <button
                    onClick={handleDeleteAllPatients}
                    disabled={patients.length === 0 || deletingAllPatients}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid #fecaca',
                      background: patients.length === 0 || deletingAllPatients ? '#f8fafc' : '#fef2f2',
                      color: patients.length === 0 || deletingAllPatients ? '#94a3b8' : '#dc2626',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      cursor: patients.length === 0 || deletingAllPatients ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Trash2 size={14} /> {deletingAllPatients ? 'Deleting...' : 'Delete All Patients'}
                  </button>
                </div>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.88rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      <th style={{ padding: '12px 16px' }}>Patient Name</th>
                      <th style={{ padding: '12px 16px' }}>Contact Info</th>
                      <th style={{ padding: '12px 16px' }}>Gender / Age</th>
                      <th style={{ padding: '12px 16px' }}>Address</th>
                      <th style={{ padding: '12px 16px' }}>Total Bookings</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map((pt) => (
                      <tr key={pt.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              background: '#e0f2fe',
                              color: '#0077e6',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '0.85rem'
                            }}>
                              {pt.full_name ? pt.full_name.charAt(0).toUpperCase() : 'P'}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#071224' }}>{pt.full_name}</div>
                              <div style={{ fontSize: '0.72rem', color: '#16a34a', fontWeight: 600 }}>Verified Patient Account</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <div style={{ color: '#071224', fontWeight: 600 }}>{pt.email}</div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{pt.mobile}</div>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#475569' }}>
                          {pt.gender || 'Not specified'} • {pt.age ? `${pt.age} yrs` : 'N/A'}
                        </td>
                        <td style={{ padding: '14px 16px', color: '#64748b', fontSize: '0.82rem', maxWidth: '200px' }}>
                          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {pt.address || '—'}
                          </div>
                        </td>
                        <td style={{ padding: '14px 16px', fontWeight: 700, color: '#0077e6' }}>
                          {pt.appointment_count ?? 0}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              onClick={() => handleViewPatient(pt.id)}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: '1px solid #e2e8f0',
                                background: '#f8fafc',
                                color: '#0077e6',
                                fontSize: '0.80rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <Eye size={13} /> View History
                            </button>
                            <button
                              onClick={() => handleDeletePatient(pt)}
                              disabled={deletingPatientId === pt.id}
                              style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: '1px solid #fecaca',
                                background: deletingPatientId === pt.id ? '#f8fafc' : '#fef2f2',
                                color: deletingPatientId === pt.id ? '#94a3b8' : '#dc2626',
                                fontSize: '0.80rem',
                                fontWeight: 700,
                                cursor: deletingPatientId === pt.id ? 'not-allowed' : 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px'
                              }}
                            >
                              <Trash2 size={13} /> {deletingPatientId === pt.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: DOCTORS DIRECTORY */}
          {/* ============================================================== */}
          {activeTab === 'doctors' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                    Consultant Doctors & Clinical Specialists
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                    Active hospital doctors available for in-clinic and emergency appointments.
                  </p>
                </div>
                <div style={{ position: 'relative' }}>
                  <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input
                    type="text"
                    placeholder="Search doctor or specialty..."
                    value={doctorSearch}
                    onChange={(e) => setDoctorSearch(e.target.value)}
                    style={{
                      padding: '8px 12px 8px 36px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '0.85rem',
                      width: '260px'
                    }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                {doctors
                  .filter(d => 
                    d.doctor_name.toLowerCase().includes(doctorSearch.toLowerCase()) || 
                    d.specialization.toLowerCase().includes(doctorSearch.toLowerCase())
                  )
                  .map((doc) => (
                    <div key={doc.id} style={{
                      background: '#ffffff',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      padding: '24px',
                      boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                          <div style={{
                            width: '54px',
                            height: '54px',
                            borderRadius: '14px',
                            background: 'linear-gradient(135deg, #0077e6 0%, #00b4d8 100%)',
                            color: '#ffffff',
                            fontWeight: 800,
                            fontSize: '1.25rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 4px 12px rgba(0, 119, 230, 0.25)'
                          }}>
                            {doc.doctor_name.replace('Dr. ', '').charAt(0)}
                          </div>
                          <div>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#071224', margin: '0 0 2px' }}>
                              {doc.doctor_name}
                            </h3>
                            <span style={{
                              background: '#e0f2fe',
                              color: '#0284c7',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '4px'
                            }}>
                              {doc.specialization}
                            </span>
                          </div>
                        </div>

                        <div style={{ fontSize: '0.84rem', color: '#475569', marginBottom: '16px', lineHeight: 1.6 }}>
                          <div><strong>Qualification:</strong> {doc.qualification}</div>
                          <div><strong>Experience:</strong> {doc.experience} Years Clinical Practice</div>
                          <div><strong>Consultation Fee:</strong> ₹{doc.consultation_fee}</div>
                          <div><strong>Schedule:</strong> {doc.available_days}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
                        <span style={{
                          background: '#dcfce7',
                          color: '#15803d',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '9999px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }}></span>
                          Active Consultant
                        </span>
                        <span style={{ fontSize: '0.78rem', color: '#64748b' }}>CarePulse Super Speciality</span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 5: DEPARTMENTS */}
          {/* ============================================================== */}
          {activeTab === 'departments' && (
            <div>
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                  CarePulse Clinical Departments & Specialized Centers
                </h2>
                <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                  High-capacity clinical divisions with active inpatient, outpatient, and intensive care coverage.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '20px' }}>
                {hospitalDepartments.map((dept) => (
                  <div key={dept.id} style={{
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '24px',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        background: '#e0f2fe',
                        color: '#0077e6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        <Building2 size={20} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#071224', margin: 0 }}>
                          {dept.name}
                        </h3>
                        <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Head: {dept.head}</span>
                      </div>
                    </div>

                    <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0 0 16px', lineHeight: 1.5 }}>
                      {dept.desc}
                    </p>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderTop: '1px solid #f1f5f9',
                      paddingTop: '14px',
                      fontSize: '0.80rem'
                    }}>
                      <span style={{ color: '#0077e6', fontWeight: 700 }}>
                        {dept.doctorsCount} Specialists
                      </span>
                      <span style={{ color: '#475569', fontWeight: 600 }}>
                        {dept.beds} Clinical Beds
                      </span>
                      {dept.emergency24x7 && (
                        <span style={{
                          background: '#fee2e2',
                          color: '#b91c1c',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '0.70rem'
                        }}>
                          24x7 Emergency
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 6: NOTIFICATIONS & REAL-TIME ALERTS CENTER */}
          {/* ============================================================== */}
          {activeTab === 'notifications' && (
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
            }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: 0 }}>
                      System Notifications & Real-Time Booking Alerts
                    </h2>
                    {unreadCount > 0 && (
                      <span style={{
                        background: '#ef4444',
                        color: '#fff',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '9999px'
                      }}>
                        {unreadCount} Unread
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '4px 0 0' }}>
                    Live audit trail of patient appointments, cancellations, and status transitions recorded in MySQL.
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      style={{
                        background: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        color: '#0077e6',
                        fontWeight: 700,
                        fontSize: '0.82rem',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <CheckCheck size={15} /> Mark All as Read
                    </button>
                  )}
                  <button
                    onClick={fetchNotifications}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      color: '#475569',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      padding: '8px 14px',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}
                  >
                    <RefreshCw size={14} className={notifLoading ? 'spin-icon' : ''} />
                  </button>
                </div>
              </div>

              {/* Filter Pills */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All Notifications' },
                  { id: 'unread', label: 'Unread Only' },
                  { id: 'booking', label: 'Booking Requests' },
                  { id: 'cancellation', label: 'Cancellations' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setNotifFilter(f.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      border: 'none',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: notifFilter === f.id ? '#0077e6' : '#f1f5f9',
                      color: notifFilter === f.id ? '#ffffff' : '#64748b'
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Notifications List */}
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px 20px', color: '#94a3b8' }}>
                  <Bell size={40} style={{ opacity: 0.4, marginBottom: '12px' }} />
                  <p style={{ fontSize: '0.94rem', fontWeight: 600, margin: 0 }}>No notifications recorded yet.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {notifications
                    .filter(n => {
                      if (notifFilter === 'unread') return !n.is_read;
                      if (notifFilter === 'booking') return n.notification_type === 'booking';
                      if (notifFilter === 'cancellation') return n.notification_type === 'cancellation';
                      return true;
                    })
                    .map((item) => (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (!item.is_read) handleMarkNotificationRead(item.id);
                          if (item.related_appointment_id) handleOpenAppointmentModal(item.related_appointment_id);
                        }}
                        style={{
                          background: item.is_read ? '#ffffff' : '#f0f9ff',
                          border: item.is_read ? '1px solid #e2e8f0' : '1px solid #bae6fd',
                          borderLeft: item.is_read ? '4px solid #cbd5e1' : '4px solid #0077e6',
                          borderRadius: '10px',
                          padding: '16px 20px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '16px',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1 }}>
                          <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '10px',
                            background: item.notification_type === 'booking' ? '#e0f2fe' : item.notification_type === 'cancellation' ? '#fee2e2' : '#f1f5f9',
                            color: item.notification_type === 'booking' ? '#0077e6' : item.notification_type === 'cancellation' ? '#ef4444' : '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            {item.notification_type === 'booking' ? <CalendarDays size={20} /> : item.notification_type === 'cancellation' ? <XCircle size={20} /> : <Bell size={20} />}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                              <h4 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#071224', margin: 0 }}>
                                {item.title}
                              </h4>
                              {!item.is_read && (
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0077e6' }}></span>
                              )}
                              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                {item.time_ago || item.created_at}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.84rem', color: '#475569' }}>
                              {item.patient_name ? (
                                <span>Patient: <strong>{item.patient_name}</strong> • Doctor: <strong>{item.doctor_name}</strong> ({item.department}) • Slot: {item.appointment_date} at {item.appointment_time}</span>
                              ) : (
                                <span>{item.message}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {item.related_appointment_id && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenAppointmentModal(item.related_appointment_id);
                              }}
                              style={{
                                background: '#f8fafc',
                                border: '1px solid #cbd5e1',
                                color: '#0077e6',
                                borderRadius: '6px',
                                padding: '6px 12px',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <Eye size={12} /> View Details
                            </button>
                          )}
                          {!item.is_read && (
                            <button
                              onClick={(e) => handleMarkNotificationRead(item.id, e)}
                              style={{
                                background: '#ffffff',
                                border: '1px solid #cbd5e1',
                                color: '#64748b',
                                borderRadius: '6px',
                                padding: '6px 10px',
                                fontSize: '0.78rem',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                              title="Mark read"
                            >
                              <Check size={12} />
                            </button>
                          )}
                          <button
                            onClick={(e) => handleDeleteNotification(item.id, e)}
                            style={{
                              background: '#ffffff',
                              border: '1px solid #fee2e2',
                              color: '#ef4444',
                              borderRadius: '6px',
                              padding: '6px 10px',
                              fontSize: '0.78rem',
                              cursor: 'pointer'
                            }}
                            title="Dismiss notification"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 7: CLINICAL & BOOKING REPORTS */}
          {/* ============================================================== */}
          {activeTab === 'reports' && (
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
            }}>
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                  Clinical Performance & Booking Analytics
                </h2>
                <p style={{ fontSize: '0.84rem', color: '#64748b', margin: 0 }}>
                  Real-time metrics, appointment completion ratios, and communication status.
                </p>
              </div>

              {/* Status Breakdown Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#071224', marginBottom: '16px' }}>
                    Appointment Fulfillment Ratios
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.80rem', fontWeight: 700, marginBottom: '4px' }}>
                        <span>Confirmed Approvals</span>
                        <span style={{ color: '#16a34a' }}>{metrics?.confirmed_appointments ?? 0}</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${metrics?.total_appointments ? (metrics.confirmed_appointments / metrics.total_appointments) * 100 : 0}%`,
                          height: '100%',
                          background: '#16a34a'
                        }} />
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.80rem', fontWeight: 700, marginBottom: '4px' }}>
                        <span>Pending Approvals</span>
                        <span style={{ color: '#f59e0b' }}>{metrics?.pending_appointments ?? 0}</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${metrics?.total_appointments ? (metrics.pending_appointments / metrics.total_appointments) * 100 : 0}%`,
                          height: '100%',
                          background: '#f59e0b'
                        }} />
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.80rem', fontWeight: 700, marginBottom: '4px' }}>
                        <span>Cancelled Bookings</span>
                        <span style={{ color: '#ef4444' }}>{metrics?.cancelled_appointments ?? 0}</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden' }}>
                        <div style={{
                          width: `${metrics?.total_appointments ? (metrics.cancelled_appointments / metrics.total_appointments) * 100 : 0}%`,
                          height: '100%',
                          background: '#ef4444'
                        }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <h3 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#071224', marginBottom: '16px' }}>
                    Multi-Channel Gateway Status
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.84rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Mail size={16} color="#0077e6" />
                        <span><strong>Gmail SMTP Delivery</strong></span>
                      </div>
                      <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '0.75rem', background: '#dcfce7', padding: '2px 8px', borderRadius: '9999px' }}>Active</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Phone size={16} color="#6366f1" />
                        <span><strong>AWS SNS SMS Gateway</strong></span>
                      </div>
                      <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '0.75rem', background: '#dcfce7', padding: '2px 8px', borderRadius: '9999px' }}>Configured</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Activity size={16} color="#10b981" />
                        <span><strong>MySQL Live Database</strong></span>
                      </div>
                      <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '0.75rem', background: '#dcfce7', padding: '2px 8px', borderRadius: '9999px' }}>Connected</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 8: SYSTEM SETTINGS */}
          {/* ============================================================== */}
          {activeTab === 'settings' && (
            <div style={{
              background: '#ffffff',
              borderRadius: '14px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
              maxWidth: '800px'
            }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: '0 0 4px' }}>
                Hospital System & Operational Parameters
              </h2>
              <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0 0 24px' }}>
                Master administrative configuration for CarePulse Super Speciality Hospital.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#071224', textTransform: 'uppercase', marginBottom: '6px' }}>
                    Hospital Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="CarePulse Super Speciality Hospital"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.88rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#071224', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Helpdesk & Appointments
                    </label>
                    <input
                      type="text"
                      readOnly
                      value="+91 (800) 247-7890"
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.88rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#071224', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Emergency Trauma Desk (24/7)
                    </label>
                    <input
                      type="text"
                      readOnly
                      value="+91 (800) 247-7891"
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#071224', textTransform: 'uppercase', marginBottom: '6px' }}>
                    Hospital Address
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="CarePulse Super Speciality Hospital, Metro Health Avenue, Medical District"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.88rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#071224', textTransform: 'uppercase', marginBottom: '6px' }}>
                    Primary Admin Dispatch Email
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="admin@hospital.com"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.88rem' }}
                  />
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: APPOINTMENT DETAILS & STATUS ACTIONS */}
      {/* ============================================================== */}
      {appointmentModalOpen && selectedAppointment && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(7, 18, 36, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '600px',
            width: '100%',
            padding: '32px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            position: 'relative'
          }}>
            <button
              onClick={() => setAppointmentModalOpen(false)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748b'
              }}
            >
              <X size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: '#e0f2fe',
                color: '#0077e6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <CalendarDays size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.20rem', fontWeight: 800, color: '#071224', margin: 0 }}>
                  Appointment Details
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#0077e6', fontWeight: 700 }}>
                  Code: {selectedAppointment.appointment_code || `#${selectedAppointment.id}`}
                </span>
              </div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '18px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Patient Name:</span>
                <strong style={{ color: '#071224' }}>{selectedAppointment.user_name || selectedAppointment.patient_name || 'Amith Sherakhane'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Patient Contact:</span>
                <span style={{ color: '#071224' }}>{selectedAppointment.user_mobile || selectedAppointment.patient_mobile}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Doctor:</span>
                <strong style={{ color: '#071224' }}>{selectedAppointment.doctor_name}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Department:</span>
                <span style={{ color: '#0284c7', fontWeight: 600 }}>{selectedAppointment.department}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Scheduled Date & Time:</span>
                <strong style={{ color: '#071224' }}>{selectedAppointment.appointment_date} at {selectedAppointment.appointment_time}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#64748b' }}>Current Status:</span>
                <div>{getStatusBadge(selectedAppointment.status)}</div>
              </div>
              {selectedAppointment.symptoms && (
                <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
                  <span style={{ color: '#64748b', display: 'block', marginBottom: '4px' }}>Reported Symptoms:</span>
                  <div style={{ color: '#071224', background: '#ffffff', padding: '8px 12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    {selectedAppointment.symptoms}
                  </div>
                </div>
              )}
            </div>

            {/* Status Change Buttons */}
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              {selectedAppointment.status === 'pending' && (
                <button
                  disabled={updatingId === selectedAppointment.id}
                  onClick={() => {
                    handleStatusChange(selectedAppointment.id, 'confirmed');
                    setAppointmentModalOpen(false);
                  }}
                  style={{
                    background: '#10b981',
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Check size={16} /> Confirm Appointment (SMS & Email)
                </button>
              )}
              {selectedAppointment.status !== 'cancelled' && (
                <button
                  disabled={updatingId === selectedAppointment.id}
                  onClick={() => {
                    handleStatusChange(selectedAppointment.id, 'cancelled');
                    setAppointmentModalOpen(false);
                  }}
                  style={{
                    background: '#fee2e2',
                    color: '#b91c1c',
                    border: '1px solid #fca5a5',
                    padding: '10px 18px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <X size={16} /> Cancel Appointment
                </button>
              )}
              <button
                onClick={() => setAppointmentModalOpen(false)}
                style={{
                  background: '#f1f5f9',
                  color: '#475569',
                  border: 'none',
                  padding: '10px 18px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: PATIENT PROFILE & BOOKING HISTORY */}
      {/* ============================================================== */}
      {patientModalOpen && selectedPatientDetails && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(7, 18, 36, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '650px',
            width: '100%',
            padding: '32px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            maxHeight: '90vh',
            overflowY: 'auto',
            position: 'relative'
          }}>
            <button
              onClick={() => setPatientModalOpen(false)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: '#f1f5f9',
                border: 'none',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#64748b'
              }}
            >
              <X size={16} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: '#e0f2fe',
                color: '#0077e6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.4rem'
              }}>
                {selectedPatientDetails.user?.full_name?.charAt(0).toUpperCase() || 'P'}
              </div>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#071224', margin: 0 }}>
                  {selectedPatientDetails.user?.full_name}
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                  {selectedPatientDetails.user?.email} • {selectedPatientDetails.user?.mobile}
                </span>
              </div>
            </div>

            <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '16px', marginBottom: '24px', fontSize: '0.86rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div><strong>Age:</strong> {selectedPatientDetails.user?.age || 'N/A'} yrs</div>
                <div><strong>Gender:</strong> {selectedPatientDetails.user?.gender || 'N/A'}</div>
                <div style={{ gridColumn: 'span 2' }}>
                  <strong>Address:</strong> {selectedPatientDetails.user?.address || 'N/A'}
                </div>
              </div>
            </div>

            <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#071224', marginBottom: '12px' }}>
              Patient Appointment History ({selectedPatientDetails.appointments?.length || 0})
            </h4>

            {(!selectedPatientDetails.appointments || selectedPatientDetails.appointments.length === 0) ? (
              <p style={{ color: '#94a3b8', fontSize: '0.88rem' }}>No previous appointments on record.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selectedPatientDetails.appointments.map(apt => (
                  <div key={apt.id} style={{
                    padding: '12px 16px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    background: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.84rem'
                  }}>
                    <div>
                      <div style={{ fontWeight: 700, color: '#071224' }}>{apt.doctor_name} ({apt.department})</div>
                      <div style={{ color: '#64748b', fontSize: '0.78rem' }}>{apt.appointment_date} at {apt.appointment_time}</div>
                    </div>
                    <div>{getStatusBadge(apt.status)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
