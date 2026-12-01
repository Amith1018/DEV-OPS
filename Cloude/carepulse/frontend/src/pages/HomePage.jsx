import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { 
  HeartPulse,
  Heart,
  Activity, 
  Stethoscope, 
  Calendar, 
  Clock, 
  ShieldCheck, 
  ArrowRight, 
  Microscope, 
  PhoneCall, 
  MapPin, 
  Mail,
  CheckCircle2,
  Building2,
  Sparkles,
  Users,
  User,
  ChevronDown,
  ChevronUp,
  UserPlus,
  Send,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  Check,
  Zap,
  Award,
  BadgeCheck,
  Phone,
  FileText,
  MessageSquare
} from 'lucide-react';

export const HomePage = () => {
  const [doctors, setDoctors] = useState([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [loadingDocs, setLoadingDocs] = useState(true);

  // FAQ Accordion state
  const [openFaq, setOpenFaq] = useState(0);

  // Contact Form State
  const [contactForm, setContactForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');

  // Newsletter State
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterSuccess, setNewsletterSuccess] = useState('');
  const [newsletterError, setNewsletterError] = useState('');

  // Fetch real doctors from backend MySQL database
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await api.get('/doctors');
        if (res.data.success) {
          setDoctors(res.data.doctors);
        }
      } catch (err) {
        console.error('Failed to load doctors:', err);
      } finally {
        setLoadingDocs(false);
      }
    };
    fetchDoctors();
  }, []);

  const specialties = ['All', 'Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Dermatology', 'General Medicine'];

  const filteredDoctors = selectedSpecialty === 'All'
    ? doctors
    : doctors.filter(doc => doc.specialization?.toLowerCase().includes(selectedSpecialty.toLowerCase()));

  // 6 Medical Departments
  const departments = [
    {
      id: 'Cardiology',
      title: 'Cardiology',
      desc: 'Advanced cardiovascular diagnostics, preventive heart care, ECG, echocardiograms, and coronary disease management.',
      icon: <Heart size={26} color="#0077e6" />,
      color: '#e0f2fe'
    },
    {
      id: 'Neurology',
      title: 'Neurology',
      desc: 'Specialized clinical diagnosis and therapy for acute stroke recovery, neuropathy, migraines, and nervous system disorders.',
      icon: <Activity size={26} color="#0077e6" />,
      color: '#e0f2fe'
    },
    {
      id: 'Orthopedics',
      title: 'Orthopedics',
      desc: 'Comprehensive bone and joint care, arthroscopy, joint reconstruction, trauma stabilization, and sports injury therapy.',
      icon: <Stethoscope size={26} color="#0077e6" />,
      color: '#e0f2fe'
    },
    {
      id: 'Pediatrics',
      title: 'Pediatrics',
      desc: 'Dedicated healthcare for newborns, children, and adolescents, covering growth assessments and routine vaccinations.',
      icon: <Users size={26} color="#0077e6" />,
      color: '#e0f2fe'
    },
    {
      id: 'Gastroenterology',
      title: 'Gastroenterology',
      desc: 'Expert care for digestive tract disorders, liver conditions, advanced endoscopic screenings, and nutritional guidance.',
      icon: <Activity size={26} color="#0077e6" />,
      color: '#e0f2fe'
    },
    {
      id: 'Pulmonology',
      title: 'Pulmonology',
      desc: 'Respiratory medicine focusing on asthma, chronic cough, COPD management, allergic bronchitis, and pulmonary diagnostics.',
      icon: <Microscope size={26} color="#0077e6" />,
      color: '#e0f2fe'
    }
  ];

  // 6 Healthcare Services
  const services = [
    {
      title: 'General Consultation',
      desc: 'Comprehensive clinical evaluations, acute symptom management, routine prescriptions, and preventive primary healthcare.',
      icon: <Stethoscope size={24} color="#0077e6" />
    },
    {
      title: 'Emergency Care',
      desc: '24/7 rapid emergency response, acute trauma resuscitation, cardiac monitoring, and dedicated ambulance triage desk.',
      icon: <Zap size={24} color="#0077e6" />
    },
    {
      title: 'Diagnostic Services',
      desc: 'Computerized clinical pathology, automated biochemistry, hematology, ECG, and digital diagnostic imaging.',
      icon: <Microscope size={24} color="#0077e6" />
    },
    {
      title: 'Preventive Health Checkups',
      desc: 'Customized wellness packages, cardiac risk profiling, diabetic surveillance, and preventive health screenings.',
      icon: <ShieldCheck size={24} color="#0077e6" />
    },
    {
      title: 'Specialist Consultation',
      desc: 'Focused multidisciplinary evaluations with senior consultants across all core surgical and medical specialties.',
      icon: <Users size={24} color="#0077e6" />
    },
    {
      title: 'Patient Support',
      desc: 'Dedicated appointment coordination, email/SMS status tracking, pharmacy assistance, and ongoing patient guidance.',
      icon: <PhoneCall size={24} color="#0077e6" />
    }
  ];

  // 6 Interactive FAQs
  const faqs = [
    {
      q: 'How can I book an appointment?',
      a: 'Click "Book Appointment" in the top navigation or visit /book. Select your preferred clinical department, choose an available doctor, select a convenient date and time slot, enter your consultation reason, and confirm.'
    },
    {
      q: 'How do I register on CarePulse?',
      a: 'Go to /register and fill in your full name, email address, mobile number, age, gender, address, and password. A secure 6-digit verification OTP will be sent to your Gmail inbox. Enter the OTP to activate your account.'
    },
    {
      q: 'How will I receive appointment confirmation?',
      a: 'Once your reservation is confirmed in our database, the system generates a unique Appointment Code (e.g. APT-20261130-1001) and immediately dispatches an official confirmation email via Gmail SMTP and an SMS notification to your mobile.'
    },
    {
      q: 'Can I cancel or reschedule my appointment?',
      a: 'Yes. Log in to your Patient Dashboard where you can view your active bookings and request a cancellation, or contact the hospital help desk directly at +91 (800) 247-7890.'
    },
    {
      q: 'How can I view my appointment history?',
      a: 'Sign in to your CarePulse account and click "My Dashboard" in the top navigation bar. Your dashboard displays your complete appointment history, doctor details, and status updates.'
    },
    {
      q: 'How can I contact the hospital?',
      a: 'You can reach our 24/7 emergency desk at +91 (800) 247-7890, email us at contact@carepulsehospital.com, or submit a message using the Contact Form on this page.'
    }
  ];

  // Handle Contact Form Submit
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactError('');
    setContactSuccess('');
    setContactLoading(true);

    try {
      const res = await api.post('/contact', contactForm);
      if (res.data.success) {
        setContactSuccess(res.data.message || 'Your inquiry has been submitted successfully.');
        setContactForm({ full_name: '', email: '', phone: '', subject: '', message: '' });
      }
    } catch (err) {
      setContactError(err.response?.data?.message || 'Failed to submit your message. Please try again or call our helpline.');
    } finally {
      setContactLoading(false);
    }
  };

  // Handle Newsletter Submit
  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    setNewsletterError('');
    setNewsletterSuccess('');
    setNewsletterLoading(true);

    try {
      const res = await api.post('/newsletter', { email: newsletterEmail });
      if (res.data.success) {
        setNewsletterSuccess(res.data.message || 'Thank you for subscribing to CarePulse Health Updates.');
        setNewsletterEmail('');
      }
    } catch (err) {
      setNewsletterError(err.response?.data?.message || 'Please enter a valid email address.');
    } finally {
      setNewsletterLoading(false);
    }
  };

  return (
    <div className="landing-page" style={{ width: '100%', overflowX: 'hidden' }}>
      
      {/* ================= 4. HERO SECTION ================= */}
      <section style={{
        padding: '70px 0 65px',
        background: 'linear-gradient(180deg, #f0f7ff 0%, #ffffff 100%)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            alignItems: 'center',
            gap: '48px'
          }}>
            {/* Left Hero Column */}
            <div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#e0f2fe',
                color: '#0077e6',
                padding: '5px 14px',
                borderRadius: '9999px',
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: '18px'
              }}>
                <Sparkles size={14} /> COMPASSIONATE HEALTHCARE EXCELLENCE
              </div>

              <h1 style={{
                fontSize: 'clamp(2.3rem, 4.2vw, 3.4rem)',
                lineHeight: 1.15,
                fontWeight: 800,
                color: '#0b1528',
                letterSpacing: '-0.02em',
                marginBottom: '18px'
              }}>
                Your Health, <br />
                <span style={{
                  background: 'linear-gradient(135deg, #0077e6 0%, #00b4d8 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent'
                }}>
                  Our Highest Priority
                </span>
              </h1>

              <p style={{
                fontSize: '1.05rem',
                color: '#475569',
                lineHeight: 1.7,
                marginBottom: '28px',
                maxWidth: '540px'
              }}>
                CarePulse Super Speciality Hospital connects you with expert doctors, advanced treatments, 
                and personalized care for you and your family with instant booking confirmations.
              </p>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '36px' }}>
                <Link 
                  to="/book" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 26px',
                    borderRadius: '9999px',
                    background: '#0077e6',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    textDecoration: 'none',
                    boxShadow: '0 6px 20px rgba(0, 119, 230, 0.3)',
                    transition: 'all 0.2s ease'
                  }}
                  className="hero-btn-primary"
                >
                  <Calendar size={17} /> Book an Appointment
                </Link>

                <a 
                  href="#doctors" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '12px 24px',
                    borderRadius: '9999px',
                    border: '1.5px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    textDecoration: 'none',
                    transition: 'all 0.2s ease'
                  }}
                  className="hero-btn-secondary"
                >
                  Explore Our Specialists <ArrowRight size={16} />
                </a>
              </div>

              {/* Highlight Badges Below Buttons */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '16px',
                paddingTop: '20px',
                borderTop: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0077e6', flexShrink: 0 }}>
                    <Stethoscope size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>Expert Doctors</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Board-certified team</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0077e6', flexShrink: 0 }}>
                    <Building2 size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>Advanced Facilities</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Modern ICU & Labs</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', flexShrink: 0 }}>
                    <PhoneCall size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0f172a' }}>24/7 Emergency</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Rapid trauma care</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Hero Side: Hospital Imagery & Floating Online Clinic Desk Card */}
            <div style={{ position: 'relative' }}>
              <div style={{
                position: 'relative',
                borderRadius: '24px',
                overflow: 'hidden',
                boxShadow: '0 20px 45px -10px rgba(0, 102, 204, 0.22)',
                border: '1px solid #e2e8f0'
              }}>
                <img 
                  src="/images/carepulse_pure_hospital.jpg" 
                  alt="CarePulse Super Speciality Hospital Building" 
                  style={{
                    width: '100%',
                    height: '420px',
                    objectFit: 'cover',
                    display: 'block'
                  }}
                />
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(11, 21, 40, 0.1) 0%, rgba(11, 21, 40, 0.4) 100%)'
                }} />
              </div>

              {/* Floating Online Clinic Desk Card */}
              <div style={{
                position: 'absolute',
                bottom: '-25px',
                right: '20px',
                left: '20px',
                maxWidth: '420px',
                margin: '0 auto',
                background: 'rgba(255, 255, 255, 0.96)',
                backdropFilter: 'blur(12px)',
                borderRadius: '16px',
                padding: '16px 20px',
                boxShadow: '0 16px 36px rgba(11, 21, 40, 0.16)',
                border: '1px solid rgba(0, 119, 230, 0.15)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#059669', boxShadow: '0 0 8px #059669' }} />
                    <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>Online Clinic Desk</span>
                  </div>
                  <span style={{ fontSize: '0.70rem', background: '#e0f2fe', color: '#0077e6', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                    Active
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', fontSize: '0.74rem', color: '#475569', marginBottom: '12px' }}>
                  <div>
                    <span style={{ display: 'block', fontWeight: 700, color: '#0f172a' }}>Consultation Timings</span>
                    <span>Mon – Sat: 8AM – 8PM</span>
                  </div>
                  <div>
                    <span style={{ display: 'block', fontWeight: 700, color: '#0f172a' }}>Emergency Dept</span>
                    <span style={{ color: '#ef4444', fontWeight: 600 }}>24/7 Rapid Response</span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                  <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Cardiology, Neuro, Ortho & more</span>
                  <Link 
                    to="/book" 
                    style={{
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      color: '#ffffff',
                      background: '#0077e6',
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      textDecoration: 'none'
                    }}
                  >
                    Schedule Consultation →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 5. MEDICAL DEPARTMENTS SECTION ================= */}
      <section id="departments" style={{ padding: '85px 0 75px', background: '#ffffff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 48px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <Activity size={13} /> CLINICAL SPECIALITIES
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Our Medical Specialities
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              Comprehensive healthcare across multiple specialities with board-certified consultants and advanced diagnostic capabilities.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '24px'
          }}>
            {departments.map((dept) => (
              <div 
                key={dept.id} 
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1.5px solid #eef2f6',
                  padding: '28px 24px',
                  transition: 'all 0.25s ease',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
                className="carepulse-dept-card"
              >
                <div>
                  <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '12px',
                    background: dept.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '18px'
                  }}>
                    {dept.icon}
                  </div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                    {dept.title}
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, marginBottom: '20px' }}>
                    {dept.desc}
                  </p>
                </div>

                <Link 
                  to={`/book?department=${encodeURIComponent(dept.id)}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#0077e6',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    textDecoration: 'none'
                  }}
                  className="explore-dept-link"
                >
                  Explore Department <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= 6. ABOUT HOSPITAL SECTION ================= */}
      <section id="about" style={{ padding: '80px 0', background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div className="container">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            alignItems: 'center',
            gap: '50px'
          }}>
            {/* Left Image & Verified Highlight Card */}
            <div style={{ position: 'relative' }}>
              <div style={{
                borderRadius: '20px',
                overflow: 'hidden',
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.08)',
                border: '1px solid #e2e8f0'
              }}>
                <img 
                  src="/images/carepulse_pure_hospital.jpg" 
                  alt="CarePulse Hospital Infrastructure" 
                  style={{ width: '100%', height: '380px', objectFit: 'cover', display: 'block' }}
                />
              </div>

              {/* Floating Verified Highlight Card */}
              <div style={{
                position: 'absolute',
                bottom: '-20px',
                left: '20px',
                background: '#0b1528',
                color: '#ffffff',
                borderRadius: '14px',
                padding: '16px 20px',
                maxWidth: '300px',
                boxShadow: '0 12px 28px rgba(11, 21, 40, 0.35)',
                border: '1px solid rgba(255, 255, 255, 0.1)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <ShieldCheck size={18} color="#38bdf8" />
                  <span style={{ fontWeight: 700, fontSize: '0.86rem' }}>Critical Care Ready</span>
                </div>
                <p style={{ fontSize: '0.74rem', color: '#cbd5e1', margin: 0, lineHeight: 1.45 }}>
                  24/7 Rapid ambulance readiness, modernized trauma suites, and confirmed specialist schedules.
                </p>
              </div>
            </div>

            {/* Right Content */}
            <div>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#e0f2fe',
                color: '#0077e6',
                padding: '4px 12px',
                borderRadius: '9999px',
                fontSize: '0.74rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                marginBottom: '12px'
              }}>
                <Building2 size={13} /> ABOUT CAREPULSE
              </div>

              <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '16px', lineHeight: 1.2 }}>
                Dedicated to Your Health and Well-being
              </h2>

              <p style={{ fontSize: '0.96rem', color: '#475569', lineHeight: 1.7, marginBottom: '24px' }}>
                CarePulse Super Speciality Hospital is committed to delivering patient-centric medical excellence. 
                With modern outpatient suites, digitized diagnostic pathways, and senior clinical consultants, 
                we ensure timely access to compassionate, specialized care for every patient.
              </p>

              {/* 4 Feature Points */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '30px' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <CheckCircle2 size={18} color="#0077e6" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Patient-Centered Care</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', lineHeight: 1.45 }}>Empathetic attention focused on patient safety and comfort.</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <CheckCircle2 size={18} color="#0077e6" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Experienced Professionals</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', lineHeight: 1.45 }}>Qualified, board-certified doctors across core branches.</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <CheckCircle2 size={18} color="#0077e6" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Modern Medical Facilities</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', lineHeight: 1.45 }}>State-of-the-art diagnostic labs and outpatient clinics.</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <CheckCircle2 size={18} color="#0077e6" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#0f172a' }}>Personalized Treatment</div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', lineHeight: 1.45 }}>Tailored consultation plans with continuous follow-up care.</div>
                  </div>
                </div>
              </div>

              <a 
                href="#services" 
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 24px',
                  borderRadius: '9999px',
                  background: '#0b2545',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  textDecoration: 'none'
                }}
              >
                Discover More About Us <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 7. WHY CHOOSE CAREPULSE SECTION ================= */}
      <section style={{ padding: '85px 0 75px', background: '#f0f7ff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 48px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#ffffff',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px',
              boxShadow: '0 2px 8px rgba(0, 119, 230, 0.1)'
            }}>
              <Award size={13} /> PATIENT ADVANTAGE
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Why Patients Choose CarePulse
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              We combine modern clinical infrastructure with patient-first ethics and digitized convenience.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '24px'
          }}>
            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              boxShadow: '0 4px 20px rgba(0, 102, 204, 0.06)',
              border: '1px solid #e2e8f0',
              transition: 'transform 0.2s ease'
            }} className="why-card">
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '18px' }}>
                <Stethoscope size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                Experienced Specialists
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Direct access to qualified medical practitioners with extensive clinical experience across primary and secondary specialties.
              </p>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              boxShadow: '0 4px 20px rgba(0, 102, 204, 0.06)',
              border: '1px solid #e2e8f0',
              transition: 'transform 0.2s ease'
            }} className="why-card">
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '18px' }}>
                <Activity size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                Modern Medical Technology
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                High-precision diagnostic pathways, digital record management, and computerized conflict-free slot scheduling.
              </p>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              boxShadow: '0 4px 20px rgba(0, 102, 204, 0.06)',
              border: '1px solid #e2e8f0',
              transition: 'transform 0.2s ease'
            }} className="why-card">
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '18px' }}>
                <Heart size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                Patient-Focused Treatment
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Unhurried consultations, dedicated attention to patient queries, and compassionate care tailored to personal needs.
              </p>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              boxShadow: '0 4px 20px rgba(0, 102, 204, 0.06)',
              border: '1px solid #e2e8f0',
              transition: 'transform 0.2s ease'
            }} className="why-card">
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '18px' }}>
                <Calendar size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                Easy Appointment Booking
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Book your confirmed slot online in under 2 minutes with instant Gmail SMTP and AWS SMS confirmations delivered directly to you.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 8. OUR DOCTORS SECTION ================= */}
      <section id="doctors" style={{ padding: '85px 0 75px', background: '#ffffff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 36px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <Users size={13} /> MEDICAL EXPERTS
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Meet Our Specialist Doctors
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              Expert care from dedicated medical professionals with verified clinical qualifications and confirmed schedules.
            </p>
          </div>

          {/* Specialization Filter Pills */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '36px'
          }}>
            {specialties.map((spec) => (
              <button
                key={spec}
                onClick={() => setSelectedSpecialty(spec)}
                style={{
                  padding: '7px 18px',
                  borderRadius: '9999px',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: selectedSpecialty === spec ? '1.5px solid #0077e6' : '1.5px solid #e2e8f0',
                  background: selectedSpecialty === spec ? '#0077e6' : '#ffffff',
                  color: selectedSpecialty === spec ? '#ffffff' : '#475569',
                  boxShadow: selectedSpecialty === spec ? '0 4px 12px rgba(0, 119, 230, 0.2)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                {spec}
              </button>
            ))}
          </div>

          {/* Doctors Grid from MySQL Backend */}
          {loadingDocs ? (
            <div style={{ textAlign: 'center', padding: '50px 0', color: '#64748b' }}>
              <div className="loading-spinner" style={{ margin: '0 auto 12px', width: '28px', height: '28px' }} />
              <div>Loading specialist directory...</div>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              background: '#f8fafc',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              maxWidth: '460px',
              margin: '0 auto'
            }}>
              <Stethoscope size={36} color="#94a3b8" style={{ marginBottom: '10px' }} />
              <h4 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                No doctors currently listed for {selectedSpecialty}
              </h4>
              <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '16px' }}>
                Please check another clinical specialty or view our full doctor directory.
              </p>
              <button 
                onClick={() => setSelectedSpecialty('All')}
                className="btn btn-secondary btn-sm"
              >
                View All Doctors
              </button>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '24px'
            }}>
              {filteredDoctors.map((doc) => (
                <div 
                  key={doc.id}
                  style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1.5px solid #eef2f6',
                    padding: '24px',
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    transition: 'all 0.2s ease'
                  }}
                  className="doctor-card"
                >
                  <div>
                    {/* Doctor Avatar / Header */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                      <div style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
                        color: '#0077e6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '1.1rem',
                        boxShadow: '0 4px 12px rgba(0, 119, 230, 0.15)',
                        flexShrink: 0
                      }}>
                        {doc.doctor_name?.split(' ').map(n => n[0]).join('').slice(0, 2) || 'DR'}
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', margin: 0 }}>
                          {doc.doctor_name}
                        </h3>
                        <span style={{
                          display: 'inline-block',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: '#0077e6',
                          background: '#e0f2fe',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                          marginTop: '4px'
                        }}>
                          {doc.specialization}
                        </span>
                      </div>
                    </div>

                    {/* Qualifications & Verified Experience */}
                    <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '14px', lineHeight: 1.5 }}>
                      <div><strong>Qualification:</strong> {doc.qualification}</div>
                      <div><strong>Experience:</strong> {doc.experience} Years Practice</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '4px' }}>
                        <strong>Available:</strong> {doc.available_days}
                      </div>
                    </div>
                  </div>

                  {/* Consultation Fee & Booking CTA */}
                  <div style={{
                    paddingTop: '14px',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div>
                      <span style={{ fontSize: '0.70rem', color: '#64748b', display: 'block' }}>Fee</span>
                      <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                        ₹{doc.consultation_fee}
                      </span>
                    </div>

                    <Link 
                      to={`/book?doctor_id=${doc.id}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 16px',
                        borderRadius: '9999px',
                        background: '#0077e6',
                        color: '#ffffff',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        boxShadow: '0 4px 12px rgba(0, 119, 230, 0.25)',
                        transition: 'all 0.2s ease'
                      }}
                      className="book-doc-btn"
                    >
                      Book Appointment
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* View All Doctors Button */}
          <div style={{ textAlign: 'center', marginTop: '36px' }}>
            <Link 
              to="/book" 
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 26px',
                borderRadius: '9999px',
                border: '1.5px solid #0077e6',
                background: '#ffffff',
                color: '#0077e6',
                fontWeight: 700,
                fontSize: '0.88rem',
                textDecoration: 'none',
                transition: 'all 0.2s ease'
              }}
              className="view-all-docs-btn"
            >
              View Full Doctor Directory <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= 9. OUR SERVICES SECTION ================= */}
      <section id="services" style={{ padding: '85px 0 75px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 48px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <ShieldCheck size={13} /> CLINICAL SERVICES
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Healthcare Services Designed Around You
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              From routine wellness checks to urgent trauma care, our departments provide coordinated healthcare solutions.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
            gap: '24px'
          }}>
            {services.map((srv, idx) => (
              <div 
                key={idx}
                style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  padding: '28px 24px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 0.2s ease'
                }}
                className="service-card"
              >
                <div>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '18px' }}>
                    {srv.icon}
                  </div>
                  <h3 style={{ fontSize: '1.18rem', fontWeight: 700, color: '#0f172a', marginBottom: '10px' }}>
                    {srv.title}
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, marginBottom: '20px' }}>
                    {srv.desc}
                  </p>
                </div>

                <Link 
                  to="/book" 
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#0077e6',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    textDecoration: 'none'
                  }}
                  className="learn-more-link"
                >
                  Schedule Appointment <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= 10. APPOINTMENT BOOKING CTA SECTION ================= */}
      <section style={{
        padding: '75px 0',
        background: 'linear-gradient(135deg, #0b2545 0%, #0066cc 60%, #0096c7 100%)',
        color: '#ffffff',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Subtle decorative circles */}
        <div style={{
          position: 'absolute',
          top: '-60px',
          right: '-60px',
          width: '280px',
          height: '280px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.06)',
          pointerEvents: 'none'
        }} />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '32px'
          }}>
            <div style={{ maxWidth: '640px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255, 255, 255, 0.15)',
                backdropFilter: 'blur(8px)',
                padding: '4px 12px',
                borderRadius: '9999px',
                fontSize: '0.74rem',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: '14px'
              }}>
                <Calendar size={13} /> RAPID CLINICAL SCHEDULING
              </div>

              <h2 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.7rem)', fontWeight: 800, lineHeight: 1.2, marginBottom: '14px' }}>
                Your Health Deserves the Best Care
              </h2>

              <p style={{ fontSize: '1.02rem', color: '#e0f2fe', lineHeight: 1.6, marginBottom: '22px' }}>
                Take the first step towards better health. Schedule your consultation with our medical specialists in seconds with zero waiting queues.
              </p>

              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '0.84rem', color: '#e0f2fe' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} color="#38bdf8" /> Real-time Slot Availability
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} color="#38bdf8" /> Gmail SMTP & SMS Alerts
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} color="#38bdf8" /> Verified Specialists
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link 
                to="/book" 
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '14px 32px',
                  borderRadius: '9999px',
                  background: '#ffffff',
                  color: '#0066cc',
                  fontWeight: 800,
                  fontSize: '1rem',
                  textDecoration: 'none',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.18)',
                  transition: 'all 0.2s ease'
                }}
                className="cta-book-btn"
              >
                <Calendar size={18} /> Book Your Appointment Now
              </Link>

              <a 
                href="tel:+918002477890" 
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px 24px',
                  borderRadius: '9999px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  border: '1px solid rgba(255, 255, 255, 0.25)'
                }}
              >
                <PhoneCall size={16} /> Helpline: +91 (800) 247-7890
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 11. PATIENT CARE PROCESS SECTION ================= */}
      <section style={{ padding: '85px 0 75px', background: '#ffffff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 50px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <CheckCircle2 size={13} /> 4 SIMPLE STEPS
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Your Healthcare Journey Made Simple
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              Booking a consultation at CarePulse takes less than two minutes from start to finish.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '24px',
            position: 'relative'
          }}>
            {/* Step 1 */}
            <div style={{
              background: '#f8fafc',
              borderRadius: '16px',
              padding: '28px 22px',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
              position: 'relative'
            }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#0077e6',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontWeight: 800,
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(0, 119, 230, 0.25)'
              }}>
                1
              </div>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Create Your Account
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
                Register securely using your email and mobile number with 6-digit Gmail OTP verification.
              </p>
            </div>

            {/* Step 2 */}
            <div style={{
              background: '#f8fafc',
              borderRadius: '16px',
              padding: '28px 22px',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
              position: 'relative'
            }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#0077e6',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontWeight: 800,
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(0, 119, 230, 0.25)'
              }}>
                2
              </div>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Choose Your Specialist
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
                Browse medical departments and select your preferred doctor based on expertise and fee.
              </p>
            </div>

            {/* Step 3 */}
            <div style={{
              background: '#f8fafc',
              borderRadius: '16px',
              padding: '28px 22px',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
              position: 'relative'
            }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#0077e6',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontWeight: 800,
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(0, 119, 230, 0.25)'
              }}>
                3
              </div>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Book Your Appointment
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
                Pick an available date and confirmed time slot with automated conflict-prevention locks.
              </p>
            </div>

            {/* Step 4 */}
            <div style={{
              background: '#f8fafc',
              borderRadius: '16px',
              padding: '28px 22px',
              border: '1px solid #e2e8f0',
              textAlign: 'center',
              position: 'relative'
            }}>
              <div style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#059669',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontWeight: 800,
                fontSize: '1.1rem',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
              }}>
                4
              </div>
              <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Receive Confirmation
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.55, margin: 0 }}>
                Receive an instant unique Appointment ID along with Gmail SMTP email & SMS confirmations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 12. PATIENT CARE COMMITMENT & REASSURANCE ================= */}
      <section style={{ padding: '75px 0', background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 40px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <ShieldCheck size={13} /> HEALTHCARE ETHICS
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Our Commitment to Patient Care
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              We uphold the highest ethical standards of patient dignity, safety, and clinical transparency.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px'
          }}>
            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
            }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <ShieldCheck size={22} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Clinical Transparency
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Clear explanations regarding diagnostic findings, treatment paths, and prescription protocols without hidden consultation charges.
              </p>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
            }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <BadgeCheck size={22} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Patient Dignity & Privacy
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Strict digital data confidentiality and empathetic bedside manners respecting each individual's comfort and healthcare choices.
              </p>
            </div>

            <div style={{
              background: '#ffffff',
              borderRadius: '16px',
              padding: '28px 24px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)'
            }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                <Activity size={22} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: '8px' }}>
                Continuous Support
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#64748b', lineHeight: 1.6, margin: 0 }}>
                Structured post-consultation assistance, prompt test result sharing, and timely reminders for follow-up review appointments.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 13. FAQ SECTION ================= */}
      <section id="faq" style={{ padding: '85px 0 75px', background: '#ffffff' }}>
        <div className="container" style={{ maxWidth: '850px' }}>
          <div style={{ textAlign: 'center', marginBottom: '44px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <HelpCircle size={13} /> GOT QUESTIONS?
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Frequently Asked Questions
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              Find clear answers to common questions about booking and patient care at CarePulse.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div 
                  key={index}
                  style={{
                    border: '1.5px solid #eef2f6',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    background: '#ffffff',
                    transition: 'border-color 0.2s ease',
                    borderColor: isOpen ? '#0077e6' : '#eef2f6'
                  }}
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '18px 22px',
                      background: isOpen ? '#f8fafc' : '#ffffff',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontWeight: 700,
                      fontSize: '0.98rem',
                      color: isOpen ? '#0077e6' : '#0f172a',
                      gap: '14px'
                    }}
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <ChevronUp size={18} color="#0077e6" /> : <ChevronDown size={18} color="#94a3b8" />}
                  </button>

                  {isOpen && (
                    <div style={{
                      padding: '0 22px 20px',
                      background: '#f8fafc',
                      color: '#475569',
                      fontSize: '0.88rem',
                      lineHeight: 1.65,
                      borderTop: '1px solid #f1f5f9'
                    }}>
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= 14. EMERGENCY CONTACT BANNER ================= */}
      <section style={{ padding: '40px 0', background: '#f8fafc', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
        <div className="container">
          <div style={{
            background: 'linear-gradient(135deg, #0b1528 0%, #1e293b 100%)',
            borderRadius: '20px',
            padding: '36px 32px',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '24px',
            boxShadow: '0 12px 32px rgba(11, 21, 40, 0.15)'
          }}>
            <div style={{ maxWidth: '580px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#ef4444', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', marginBottom: '8px' }}>
                <Zap size={14} /> 24/7 EMERGENCY & CRITICAL CARE
              </div>
              <h3 style={{ fontSize: '1.65rem', fontWeight: 800, margin: '0 0 8px 0', letterSpacing: '-0.01em' }}>
                Need Medical Assistance?
              </h3>
              <p style={{ color: '#cbd5e1', fontSize: '0.90rem', margin: 0, lineHeight: 1.5 }}>
                Our emergency trauma desk and on-call specialist team are ready around the clock for immediate assistance.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <a 
                href="tel:+918002477890" 
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 24px',
                  borderRadius: '9999px',
                  background: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.94rem',
                  textDecoration: 'none',
                  boxShadow: '0 4px 14px rgba(239, 68, 68, 0.35)'
                }}
              >
                <PhoneCall size={16} /> +91 (800) 247-7890
              </a>

              <a 
                href="#contact" 
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '12px 22px',
                  borderRadius: '9999px',
                  border: '1.5px solid rgba(255, 255, 255, 0.3)',
                  background: 'rgba(255, 255, 255, 0.08)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.90rem',
                  textDecoration: 'none'
                }}
              >
                Contact Hospital Desk
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 15. CONTACT SECTION ================= */}
      <section id="contact" style={{ padding: '85px 0 75px', background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 48px' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: '#e0f2fe',
              color: '#0077e6',
              padding: '4px 12px',
              borderRadius: '9999px',
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              marginBottom: '10px'
            }}>
              <Mail size={13} /> REACH OUT TO US
            </div>
            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.02em', marginBottom: '12px' }}>
              Get in Touch with CarePulse
            </h2>
            <p style={{ color: '#64748b', fontSize: '0.96rem', lineHeight: 1.6 }}>
              Have questions regarding appointments, diagnostics, or patient care? Our clinical administration team is here to assist you.
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
            gap: '36px',
            alignItems: 'stretch'
          }}>
            {/* Left Column: Hospital Contact Details & Campus Info */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Address Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                padding: '24px',
                border: '1.5px solid #eef2f6',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                gap: '16px',
                alignItems: 'flex-start',
                transition: 'transform 0.2s ease'
              }} className="contact-info-card">
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #e0f2fe 0%, #bae6fd 100%)',
                  color: '#0077e6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(0, 119, 230, 0.15)'
                }}>
                  <MapPin size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '1.02rem', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0' }}>Hospital Address</h4>
                  <p style={{ fontSize: '0.86rem', color: '#64748b', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                    CarePulse Super Speciality Hospital, Metro Health Avenue, Medical District
                  </p>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    color: '#0077e6',
                    background: '#f0f9ff',
                    padding: '3px 8px',
                    borderRadius: '6px'
                  }}>
                    <CheckCircle2 size={12} color="#0077e6" /> Valet Parking & Wheelchair Access Available
                  </span>
                </div>
              </div>

              {/* Telephone & Emergency Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                padding: '24px',
                border: '1.5px solid #eef2f6',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                gap: '16px',
                alignItems: 'flex-start',
                transition: 'transform 0.2s ease'
              }} className="contact-info-card">
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #fef2f2 0%, #fecaca 100%)',
                  color: '#ef4444',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(239, 68, 68, 0.15)'
                }}>
                  <PhoneCall size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '4px' }}>
                    <h4 style={{ fontSize: '1.02rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>Helpline & Emergency</h4>
                    <span style={{ fontSize: '0.70rem', background: '#fef2f2', color: '#ef4444', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                      24/7 Live
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
                    <a href="tel:+918002477890" style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0077e6', textDecoration: 'none' }}>
                      Emergency: +91 (800) 247-7890
                    </a>
                    <a href="tel:+918002477891" style={{ fontSize: '0.84rem', color: '#64748b', textDecoration: 'none' }}>
                      Hospital Helpdesk: +91 (800) 247-7891
                    </a>
                  </div>
                </div>
              </div>

              {/* Working Hours & Inquiries Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                padding: '24px',
                border: '1.5px solid #eef2f6',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.04)',
                display: 'flex',
                gap: '16px',
                alignItems: 'flex-start',
                transition: 'transform 0.2s ease'
              }} className="contact-info-card">
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #ecfdf5 0%, #a7f3d0 100%)',
                  color: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.15)'
                }}>
                  <Clock size={22} />
                </div>
                <div style={{ flex: 1 }}>
                  <h4 style={{ fontSize: '1.02rem', fontWeight: 700, color: '#0f172a', margin: '0 0 4px 0' }}>Consultation & Working Hours</h4>
                  <p style={{ fontSize: '0.84rem', color: '#475569', margin: '0 0 6px 0', lineHeight: 1.5 }}>
                    <strong>OPD Consultations:</strong> Monday – Saturday: 8:00 AM – 8:00 PM<br />
                    <strong>Emergency Department:</strong> 24 Hours / 7 Days Open
                  </p>
                  <a href="mailto:contact@carepulsehospital.com" style={{ fontSize: '0.82rem', color: '#0077e6', textDecoration: 'none', fontWeight: 600 }}>
                    Official Email: contact@carepulsehospital.com
                  </a>
                </div>
              </div>

              {/* Urgent Admission Notice */}
              <div style={{
                background: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%)',
                borderRadius: '14px',
                padding: '14px 18px',
                border: '1px solid #bae6fd',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '0.82rem',
                color: '#0369a1'
              }}>
                <Zap size={18} color="#0284c7" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Immediate emergency admission?</strong> Walk in directly to our 24/7 Emergency Triage center without prior appointment.
                </span>
              </div>
            </div>

            {/* Right Column: Premium Contact Form */}
            <div style={{
              background: '#ffffff',
              borderRadius: '20px',
              padding: '36px 32px',
              border: '1.5px solid #eef2f6',
              boxShadow: '0 12px 36px rgba(0, 102, 204, 0.06)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: '#e0f2fe',
                    color: '#0077e6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Send size={18} />
                  </div>
                  <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.01em' }}>
                    Send Us a Message
                  </h3>
                </div>
                <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '22px' }}>
                  Fill in your details below and our hospital patient relations team will respond promptly.
                </p>

                {contactSuccess && (
                  <div className="form-alert form-alert-success" style={{ marginBottom: '18px', padding: '10px 14px', fontSize: '0.84rem' }}>
                    <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                    <span>{contactSuccess}</span>
                  </div>
                )}

                {contactError && (
                  <div className="form-alert form-alert-error" style={{ marginBottom: '18px', padding: '10px 14px', fontSize: '0.84rem' }}>
                    <AlertCircle size={16} style={{ flexShrink: 0 }} />
                    <span>{contactError}</span>
                  </div>
                )}

                <form onSubmit={handleContactSubmit}>
                  {/* Row 1: Full Name & Email Address */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                        Full Name <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <User size={15} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                        <input 
                          type="text" 
                          className="form-control"
                          placeholder="e.g. Rahul Sharma"
                          value={contactForm.full_name}
                          onChange={(e) => setContactForm({ ...contactForm, full_name: e.target.value })}
                          style={{ paddingLeft: '38px', height: '42px' }}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                        Email Address <span style={{ color: '#ef4444' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <Mail size={15} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                        <input 
                          type="email" 
                          className="form-control"
                          placeholder="e.g. rahul@example.com"
                          value={contactForm.email}
                          onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                          style={{ paddingLeft: '38px', height: '42px' }}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 2: Phone Number & Subject */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                        Phone Number
                      </label>
                      <div style={{ position: 'relative' }}>
                        <Phone size={15} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                        <input 
                          type="tel" 
                          className="form-control"
                          placeholder="e.g. +91 9876543210"
                          value={contactForm.phone}
                          onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                          style={{ paddingLeft: '38px', height: '42px' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                        Subject
                      </label>
                      <div style={{ position: 'relative' }}>
                        <FileText size={15} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} />
                        <input 
                          type="text" 
                          className="form-control"
                          placeholder="e.g. Doctor Consultation Inquiry"
                          value={contactForm.subject}
                          onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                          style={{ paddingLeft: '38px', height: '42px' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Message Field */}
                  <div style={{ marginBottom: '20px' }}>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
                      Message <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <MessageSquare size={15} style={{ position: 'absolute', left: '13px', top: '14px', color: '#94a3b8', pointerEvents: 'none' }} />
                      <textarea 
                        className="form-control"
                        rows={4}
                        placeholder="How can our clinical team help you today? Please describe your query."
                        value={contactForm.message}
                        onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                        style={{ paddingLeft: '38px', paddingTop: '12px', minHeight: '110px' }}
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={contactLoading}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      width: '100%',
                      height: '46px',
                      borderRadius: '9999px',
                      background: 'linear-gradient(135deg, #0077e6 0%, #0096c7 100%)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.94rem',
                      border: 'none',
                      cursor: 'pointer',
                      boxShadow: '0 6px 18px rgba(0, 119, 230, 0.3)',
                      transition: 'all 0.2s ease'
                    }}
                    className="contact-submit-btn"
                  >
                    {contactLoading ? (
                      <>
                        <div className="loading-spinner" style={{ width: '15px', height: '15px', borderTopColor: '#fff' }} />
                        <span>Sending Message...</span>
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>

        <style>{`
          .contact-info-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 24px rgba(0, 119, 230, 0.08) !important;
            border-color: #0077e6 !important;
          }
          .contact-submit-btn:hover {
            transform: translateY(-1px);
            box-shadow: 0 8px 24px rgba(0, 119, 230, 0.4) !important;
          }
        `}</style>
      </section>

      {/* ================= 16. NEWSLETTER / PATIENT UPDATES SECTION ================= */}
      <section style={{ padding: '60px 0', background: '#f0f7ff', borderTop: '1px solid #e0effe' }}>
        <div className="container" style={{ maxWidth: '780px' }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            padding: '36px 32px',
            textAlign: 'center',
            boxShadow: '0 12px 32px rgba(0, 102, 204, 0.08)',
            border: '1.5px solid #dbeafe'
          }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#e0f2fe', color: '#0077e6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <Mail size={22} />
            </div>

            <h3 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
              Subscribe to CarePulse Health Insights
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#64748b', maxWidth: '520px', margin: '0 auto 20px', lineHeight: 1.55 }}>
              Receive seasonal wellness updates, preventive healthcare advisories, and hospital announcements directly in your inbox.
            </p>

            {newsletterSuccess && (
              <div className="form-alert form-alert-success" style={{ maxWidth: '480px', margin: '0 auto 16px', padding: '6px 12px', fontSize: '0.80rem' }}>
                <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
                <span>{newsletterSuccess}</span>
              </div>
            )}

            {newsletterError && (
              <div className="form-alert form-alert-error" style={{ maxWidth: '480px', margin: '0 auto 16px', padding: '6px 12px', fontSize: '0.80rem' }}>
                <AlertCircle size={15} style={{ flexShrink: 0 }} />
                <span>{newsletterError}</span>
              </div>
            )}

            <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '10px', maxWidth: '480px', margin: '0 auto', flexWrap: 'wrap' }}>
              <input 
                type="email" 
                className="form-control"
                placeholder="Enter your email address"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                style={{ flex: 1, minWidth: '220px', borderRadius: '9999px', padding: '10px 18px' }}
                required
              />
              <button 
                type="submit" 
                disabled={newsletterLoading}
                style={{
                  padding: '10px 22px',
                  borderRadius: '9999px',
                  background: '#0077e6',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0, 119, 230, 0.25)'
                }}
              >
                {newsletterLoading ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Custom Component Hover Styles */}
      <style>{`
        .carepulse-dept-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 28px rgba(0, 119, 230, 0.12) !important;
          border-color: #0077e6 !important;
        }
        .hero-btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 119, 230, 0.4) !important;
        }
        .hero-btn-secondary:hover {
          border-color: #0077e6 !important;
          color: #0077e6 !important;
        }
        .why-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(0, 119, 230, 0.12) !important;
        }
        .doctor-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08) !important;
          border-color: #0077e6 !important;
        }
        .book-doc-btn:hover {
          background: #0052a3 !important;
          transform: translateY(-1px);
        }
        .view-all-docs-btn:hover {
          background: #0077e6 !important;
          color: #ffffff !important;
        }
        .service-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 12px 28px rgba(0, 102, 204, 0.1) !important;
          border-color: #0077e6 !important;
        }
        .cta-book-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.25) !important;
        }
      `}</style>
    </div>
  );
};

export default HomePage;
