import React from 'react';
import { 
  HeartPulse, 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  ShieldCheck, 
  Facebook, 
  Twitter, 
  Instagram, 
  Linkedin,
  Calendar,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer = () => {
  return (
    <footer style={{
      background: '#071224',
      color: '#94a3b8',
      padding: '70px 0 24px',
      borderTop: '1px solid rgba(255, 255, 255, 0.08)'
    }}>
      <div className="container">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '40px',
          marginBottom: '50px'
        }}>
          {/* Column 1 – Hospital */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#ffffff', marginBottom: '16px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #0077e6 0%, #00b4d8 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px rgba(0, 119, 230, 0.3)'
              }}>
                <HeartPulse size={22} />
              </div>
              <div>
                <span style={{ fontSize: '1.25rem', fontWeight: '800', color: '#ffffff' }}>Care<span style={{ color: '#38bdf8' }}>Pulse</span></span>
                <span style={{ display: 'block', fontSize: '0.64rem', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Super Speciality Hospital
                </span>
              </div>
            </div>
            <p style={{ fontSize: '0.88rem', lineHeight: '1.7', marginBottom: '20px', color: '#94a3b8' }}>
              Delivering patient-centric clinical excellence, advanced medical diagnostics, and prompt specialist appointments with zero waiting time.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <a href="#facebook" aria-label="Facebook" style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', textDecoration: 'none', transition: 'all 0.2s ease' }} className="footer-social-btn">
                <Facebook size={15} />
              </a>
              <a href="#twitter" aria-label="Twitter" style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', textDecoration: 'none', transition: 'all 0.2s ease' }} className="footer-social-btn">
                <Twitter size={15} />
              </a>
              <a href="#instagram" aria-label="Instagram" style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', textDecoration: 'none', transition: 'all 0.2s ease' }} className="footer-social-btn">
                <Instagram size={15} />
              </a>
              <a href="#linkedin" aria-label="LinkedIn" style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', textDecoration: 'none', transition: 'all 0.2s ease' }} className="footer-social-btn">
                <Linkedin size={15} />
              </a>
            </div>
          </div>

          {/* Column 2 – Quick Links */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '0.96rem', fontWeight: '700', marginBottom: '18px', letterSpacing: '0.02em' }}>Quick Links</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem' }}>
              <li><Link to="/" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Home</Link></li>
              <li><a href="/#about" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">About</a></li>
              <li><a href="/#departments" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Departments</a></li>
              <li><a href="/#doctors" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Doctors</a></li>
              <li><a href="/#services" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Services</a></li>
              <li><a href="/#contact" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Contact</a></li>
            </ul>
          </div>

          {/* Column 3 – Patient Resources */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '0.96rem', fontWeight: '700', marginBottom: '18px', letterSpacing: '0.02em' }}>Patient Resources</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem' }}>
              <li><Link to="/login" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Login to Account</Link></li>
              <li><Link to="/register" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Register Patient Profile</Link></li>
              <li><Link to="/book" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Book Appointment</Link></li>
              <li><Link to="/dashboard" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">My Appointments</Link></li>
              <li><a href="/#faq" style={{ color: '#94a3b8', textDecoration: 'none', transition: 'color 0.2s ease' }} className="footer-link">Frequently Asked Questions</a></li>
            </ul>
          </div>

          {/* Column 4 – Contact Information */}
          <div>
            <h4 style={{ color: '#ffffff', fontSize: '0.96rem', fontWeight: '700', marginBottom: '18px', letterSpacing: '0.02em' }}>Contact Information</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.88rem' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <MapPin size={17} style={{ color: '#38bdf8', flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <div style={{ color: '#fff', fontWeight: '600' }}>Hospital Location</div>
                  <div style={{ color: '#94a3b8', lineHeight: 1.5 }}>CarePulse Hospital, Metro Health Avenue, Medical District</div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <Phone size={17} style={{ color: '#38bdf8', flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <div style={{ color: '#fff', fontWeight: '600' }}>Emergency Helpline</div>
                  <div><a href="tel:+918002477890" style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 600 }}>+91 (800) 247-7890</a></div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <Mail size={17} style={{ color: '#38bdf8', flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <div style={{ color: '#fff', fontWeight: '600' }}>Official Email</div>
                  <div><a href="mailto:contact@carepulsehospital.com" style={{ color: '#94a3b8', textDecoration: 'none' }}>contact@carepulsehospital.com</a></div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <Clock size={17} style={{ color: '#38bdf8', flexShrink: 0, marginTop: '3px' }} />
                <div>
                  <div style={{ color: '#fff', fontWeight: '600' }}>Working Hours</div>
                  <div style={{ color: '#94a3b8', fontSize: '0.82rem' }}>OPD: Mon–Sat 8AM–8PM<br /><span style={{ color: '#38bdf8' }}>Emergency: 24/7 Available</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          paddingTop: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '0.82rem',
          color: '#64748b'
        }}>
          <div>
            © {new Date().getFullYear()} CarePulse Super Speciality Hospital. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '20px' }}>
            <a href="#privacy" style={{ color: '#64748b', textDecoration: 'none' }} className="footer-link">Privacy Policy</a>
            <a href="#terms" style={{ color: '#64748b', textDecoration: 'none' }} className="footer-link">Terms & Conditions</a>
          </div>
        </div>
      </div>

      <style>{`
        .footer-link:hover { color: #38bdf8 !important; }
        .footer-social-btn:hover { background: #0077e6 !important; color: #fff !important; transform: translateY(-2px); }
      `}</style>
    </footer>
  );
};

export default Footer;
