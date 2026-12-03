import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { publicService } from '../../services/publicService';
import { patientService } from '../../services/patientService';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage } from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

export const PatientBookAppointmentPage = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);

  const [hospitalId, setHospitalId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [appointmentTime, setAppointmentTime] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    publicService.listHospitals({ per_page: 100 }).then((r) => setHospitals(r.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setDepartmentId('');
    setDoctorId('');
    setSlots([]);
    if (!hospitalId) {
      setDepartments([]);
      setDoctors([]);
      return;
    }
    publicService.listDepartments({ hospital_id: hospitalId }).then((r) => setDepartments(r.items || [])).catch(() => {});
    publicService.listDoctors({ hospital_id: hospitalId, per_page: 100 }).then((r) => setDoctors(r.items || [])).catch(() => {});
  }, [hospitalId]);

  useEffect(() => {
    if (!hospitalId) return;
    publicService
      .listDoctors({ hospital_id: hospitalId, department_id: departmentId || undefined, per_page: 100 })
      .then((r) => setDoctors(r.items || []))
      .catch(() => {});
  }, [hospitalId, departmentId]);

  useEffect(() => {
    setAppointmentTime('');
    if (!doctorId || !appointmentDate) {
      setSlots([]);
      return;
    }
    publicService
      .getDoctorSlots(doctorId, appointmentDate)
      .then((r) => setSlots(r.slots || []))
      .catch(() => setSlots([]));
  }, [doctorId, appointmentDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!appointmentTime) {
      showToast('Please select an available time slot.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await patientService.bookAppointment({
        hospital_id: Number(hospitalId),
        department_id: departmentId ? Number(departmentId) : null,
        doctor_id: Number(doctorId),
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        reason,
      });
      showToast(`Appointment ${res.appointment.appointment_code} booked!`, 'success');
      navigate('/patient/appointments');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Book Appointment" subtitle="Select hospital, department, specialist, date, and open time slot">
      <form onSubmit={handleSubmit} className="mc-card" style={{ maxWidth: 760 }}>
        <div className="mc-grid-2">
          <div className="mc-form-group">
            <label className="mc-label">1. Select Hospital</label>
            <select className="mc-select" value={hospitalId} onChange={(e) => setHospitalId(e.target.value)} required>
              <option value="">Choose Hospital...</option>
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>{h.name} ({h.city})</option>
              ))}
            </select>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">2. Department (Optional)</label>
            <select className="mc-select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)} disabled={!hospitalId}>
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">3. Select Doctor</label>
            <select className="mc-select" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} disabled={!hospitalId} required>
              <option value="">Choose Doctor...</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.doctor_name} — {d.specialization} ({formatCurrency(d.consultation_fee)})
                </option>
              ))}
            </select>
          </div>
          <div className="mc-form-group">
            <label className="mc-label">4. Appointment Date</label>
            <input
              type="date"
              className="mc-input"
              min={new Date().toISOString().slice(0, 10)}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="mc-form-group">
          <label className="mc-label">5. Select Available Time Slot</label>
          {slots.length === 0 ? (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {doctorId ? 'No slots available for this date.' : 'Select a doctor and date to view available slots.'}
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {slots.map((s) => (
                <button
                  key={s.time}
                  type="button"
                  disabled={!s.available}
                  onClick={() => setAppointmentTime(s.time)}
                  className={`mc-btn mc-btn-sm ${appointmentTime === s.time ? 'mc-btn-primary' : 'mc-btn-outline'}`}
                >
                  {s.time} {!s.available && '(Booked)'}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mc-form-group">
          <label className="mc-label">6. Reason for Visit</label>
          <textarea rows={3} className="mc-textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe symptoms or consultation purpose..." />
        </div>

        <button type="submit" className="mc-btn mc-btn-primary" disabled={submitting}>
          <CalendarCheck size={16} /> {submitting ? 'Confirming Booking...' : 'Confirm Appointment Booking'}
        </button>
      </form>
    </DashboardLayout>
  );
};
