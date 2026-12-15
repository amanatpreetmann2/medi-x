import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import RetryAlert from "../components/RetryAlert";
import {
  Calendar,
  Clock,
  MapPin,
  Plus,
  CheckCircle2,
  X,
  CalendarCheck,
  CalendarX,
  CalendarDays,
  Loader2
} from "lucide-react";
import { sendEmailNotification } from "../utils/emailService";
import { useSelector, useDispatch } from "react-redux";
import {
  selectAllAppointments,
  selectAppointmentsStatus,
  selectAppointmentsError,
  addAppointment as addApptAction,
  rescheduleAppointment as rescheduleApptAction,
  cancelAppointment as cancelApptAction,
  fetchAppointments
} from "../store/slices/appointmentsSlice";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { DOCTORS } from "../data/doctors";
import { DISEASES_CATALOG } from "../data/diseasesAndMeds";

export default function Appointments({ user: propUser, showToast: propShowToast }) {
  const { user: authUser } = useAuth();
  const { showToast: contextShowToast } = useToast();
  const user = propUser || authUser;
  const showToast = propShowToast || contextShowToast;

  const dispatch = useDispatch();
  const appointments = useSelector(selectAllAppointments);
  const apptsStatus = useSelector(selectAppointmentsStatus);
  const apptsError = useSelector(selectAppointmentsError);

  const patient = user;
  const patientKey = user?._id || user?.patientId || user?.id;

  const [tab, setTab] = useState("Upcoming");
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [rescheduleModalAppt, setRescheduleModalAppt] = useState(null);
  const [cancelModalAppt, setCancelModalAppt] = useState(null);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Reschedule form state
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("10:00 AM");

  // Booking form state
  const [bookDoctor, setBookDoctor] = useState("Dr. Manav Sharma");
  const [bookSpecialty, setBookSpecialty] = useState("Cardiology");
  const [bookDate, setBookDate] = useState(() => new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0]);
  const [bookTime, setBookTime] = useState("10:30 AM");
  const [bookDepartment, setBookDepartment] = useState("Cardiovascular Care Center - Suite 4B");
  const [bookReason, setBookReason] = useState("");
  const [sendEmailPrompt, setSendEmailPrompt] = useState(true);

  // Sync Redux state whenever patient changes
  useEffect(() => {
    if (patientKey && apptsStatus === "idle") {
      dispatch(fetchAppointments());
    }
  }, [patientKey, apptsStatus, dispatch]);

  const notify = (msg, type = "success") => {
    setToastMessage(msg);
    if (showToast) showToast(msg, type);
    setTimeout(() => setToastMessage(""), 4000);
  };

  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = (searchParams.get("q") || "").trim();

  useEffect(() => {
    if (searchParams.get("book") === "1") {
      const requestedDoctor = searchParams.get("doctor");
      const matched = DOCTORS.find((d) => d.name === requestedDoctor);
      if (matched) {
        setBookDoctor(matched.name);
        setBookSpecialty(matched.specialty);
        setBookDepartment(matched.department || `${matched.specialty} Wing`);
      }
      setIsBookModalOpen(true);
    }
  }, [searchParams]);

  // Filter Upcoming vs Past/Cancelled from Redux store (and optional ?q= search query)
  const matchesQuery = (appt) => {
    if (!urlQuery) return true;
    const q = urlQuery.toLowerCase();
    return `${appt.doctor || ""} ${appt.specialty || ""} ${appt.reason || ""} ${appt.department || ""} ${appt.date || ""} ${appt.status || ""}`
      .toLowerCase()
      .includes(q);
  };
  const upcomingList = appointments.filter(a => a.status === 'Upcoming' && matchesQuery(a));
  const pastList = appointments.filter(a => (a.status === 'Completed' || a.status === 'Cancelled') && matchesQuery(a));

  useEffect(() => {
    if (urlQuery && upcomingList.length === 0 && pastList.length > 0) {
      setTab("Past");
    }
  }, [urlQuery, upcomingList.length, pastList.length]);

  // Handle Reschedule via Redux Thunk -> MongoDB
  const handleConfirmReschedule = async (e) => {
    e.preventDefault();
    if (!newDate) return;

    try {
      await dispatch(rescheduleApptAction({
        appointmentId: rescheduleModalAppt.id || rescheduleModalAppt._id,
        newDate,
        newTime
      })).unwrap();

      setRescheduleModalAppt(null);
      notify(`✓ Appointment rescheduled to ${newDate} at ${newTime}`);

      if (sendEmailPrompt && patient) {
        sendEmailNotification({
          type: 'appointment_confirmation',
          patient,
          appointment: { ...rescheduleModalAppt, date: newDate, time: newTime },
          recipient: { name: patient.name, email: patient.email }
        });
      }
    } catch (err) {
      notify(err || "Failed to reschedule appointment", "error");
    }
  };

  // Handle Cancel via Redux Thunk -> MongoDB
  const handleConfirmCancel = async () => {
    if (!cancelModalAppt) return;
    try {
      await dispatch(cancelApptAction({
        appointmentId: cancelModalAppt.id || cancelModalAppt._id
      })).unwrap();
      setCancelModalAppt(null);
      notify(`Appointment was successfully cancelled.`);
    } catch (err) {
      notify(err || "Failed to cancel appointment", "error");
    }
  };

  // Handle Booking via Redux Thunk -> MongoDB
  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!bookDoctor || !bookDate) return;

    const appointmentData = {
      doctor: bookDoctor,
      specialty: bookSpecialty,
      date: bookDate,
      time: bookTime,
      department: bookDepartment,
      reason: bookReason || 'Routine Clinical Consultation'
    };

    try {
      await dispatch(addApptAction({ appointmentData })).unwrap();
      setIsBookModalOpen(false);
      setBookReason("");
      notify(`✓ Appointment booked with ${bookDoctor} on ${bookDate}`);

      if (sendEmailPrompt && patient) {
        sendEmailNotification({
          type: 'appointment_confirmation',
          patient,
          appointment: appointmentData,
          recipient: { name: patient.name, email: patient.email }
        });
      }
    } catch (err) {
      notify(err || "Failed to book appointment", "error");
    }
  };

  return (
    <main className="content">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            right: "24px",
            background: "#0F172A",
            color: "#FFFFFF",
            padding: "12px 20px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            fontWeight: 600,
            zIndex: 9999,
            animation: "fadeInUp 0.3s ease"
          }}
        >
          <CheckCircle2 size={18} color="#10B981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* UNIFIED PAGE HEADER */}
      <PageHeader
        badge="Patient Scheduling System"
        badgeIcon={CalendarDays}
        title="My Appointments"
        subtitle={<>Consultations, diagnostic visits, and clinical reviews for <strong>{patient?.name}</strong>.</>}
        actions={
          <button
            type="button"
            onClick={() => setIsBookModalOpen(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "linear-gradient(135deg, #0B4F8A 0%, #0070BA 100%)",
              color: "#FFFFFF",
              padding: "10px 18px",
              borderRadius: "10px",
              border: "none",
              fontWeight: 600,
              fontSize: "0.9rem",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(11, 79, 138, 0.25)"
            }}
          >
            <Plus size={18} />
            Book Appointment
          </button>
        }
      />

      {apptsStatus === "loading" && appointments.length === 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 16px", marginBottom: "16px", borderRadius: "10px", background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF", fontSize: "13px", fontWeight: 600 }}>
          <Loader2 size={16} className="spin" />
          <span>Loading appointments from MongoDB...</span>
        </div>
      )}

      <RetryAlert
        message={apptsError}
        onRetry={() => dispatch(fetchAppointments())}
        style={{ marginBottom: "16px" }}
      />

      {/* TABS: UPCOMING & PAST (Unified Divider Spacing) */}
      <div className="medix-tabs-divider">
        <button
          type="button"
          onClick={() => setTab("Upcoming")}
          style={{
            padding: "8px 18px",
            borderRadius: "8px",
            border: "none",
            background: tab === "Upcoming" ? "#0B4F8A" : "var(--color-subtle-bg, #F1F5F9)",
            color: tab === "Upcoming" ? "#FFFFFF" : "var(--muted, #475569)",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px"
          }}
        >
          <CalendarCheck size={16} />
          Upcoming Visits ({upcomingList.length})
        </button>

        <button
          type="button"
          onClick={() => setTab("Past")}
          style={{
            padding: "8px 18px",
            borderRadius: "8px",
            border: "none",
            background: tab === "Past" ? "#0B4F8A" : "var(--color-subtle-bg, #F1F5F9)",
            color: tab === "Past" ? "#FFFFFF" : "var(--muted, #475569)",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px"
          }}
        >
          <Clock size={16} />
          Past & History ({pastList.length})
        </button>

        {urlQuery && (
          <button
            type="button"
            className="search-filter-chip"
            onClick={() => setSearchParams({})}
            title="Clear appointment search filter"
          >
            <span>Filtered: &ldquo;{urlQuery}&rdquo;</span>
            <X size={14} />
          </button>
        )}
      </div>

      {/* APPOINTMENTS LIST */}
      {tab === "Upcoming" ? (
        upcomingList.length === 0 ? (
          <div style={{ padding: "40px 20px", textAlign: "center", background: "var(--color-card-bg, #FFFFFF)", borderRadius: "16px", border: "1px dashed var(--border, #CBD5E1)", color: "var(--muted, #64748B)" }}>
            <Calendar size={32} style={{ display: "block", margin: "0 auto 10px auto", opacity: 0.5 }} />
            <h3 style={{ margin: "0 0 6px 0", color: "var(--text, #0F172A)" }}>No Upcoming Appointments</h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "14px", color: "var(--muted, #64748B)" }}>You do not have any upcoming visits scheduled currently.</p>
            <button
              type="button"
              onClick={() => setIsBookModalOpen(true)}
              style={{ padding: "8px 16px", background: "#0B4F8A", color: "#FFFFFF", borderRadius: "8px", border: "none", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}
            >
              Book New Appointment
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
            {upcomingList.map(appt => (
              <div
                key={appt.id}
                style={{
                  background: "var(--color-card-bg, #FFFFFF)",
                  border: "1.5px solid var(--border, #E2E8F0)",
                  borderRadius: "16px",
                  padding: "20px",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.03)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
                    <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                      <div style={{ background: "var(--light-blue, #EFF6FF)", border: "1.5px solid var(--border, #BFDBFE)", borderRadius: "10px", padding: "6px 12px", textAlign: "center" }}>
                        <span style={{ display: "block", fontSize: "10px", fontWeight: 800, color: "var(--blue, #1E40AF)" }}>{appt.month}</span>
                        <span style={{ display: "block", fontSize: "18px", fontWeight: 800, color: "var(--blue-dark, #0B4F8A)" }}>{appt.day}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--teal, #00A896)" }}>{appt.id}</span>
                        <h3 style={{ margin: "2px 0", fontSize: "1.05rem", fontWeight: 800, color: "var(--text, #0F172A)" }}>{appt.doctor}</h3>
                        <span style={{ fontSize: "12px", color: "var(--muted, #64748B)" }}>{appt.specialty}</span>
                      </div>
                    </div>
                    <span style={{ fontSize: "11px", fontWeight: 700, padding: "3px 8px", borderRadius: "6px", background: "#DCFCE7", color: "#166534" }}>
                      UPCOMING
                    </span>
                  </div>

                  <div style={{ background: "var(--color-subtle-bg, #F8FAFC)", border: "1px solid var(--border, #E2E8F0)", borderRadius: "10px", padding: "10px 12px", margin: "10px 0", fontSize: "12px", color: "var(--text, #475569)" }}>
                    <p style={{ margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "6px", color: "var(--text, #334155)" }}>
                      <Clock size={14} color="var(--blue, #0B4F8A)" /> <strong>Time:</strong> {appt.time}
                    </p>
                    <p style={{ margin: "0 0 4px 0", display: "flex", alignItems: "center", gap: "6px", color: "var(--text, #334155)" }}>
                      <MapPin size={14} color="var(--blue, #0B4F8A)" /> <strong>Location:</strong> {appt.department}
                    </p>
                    <p style={{ margin: 0, color: "var(--text, #334155)" }}>
                      <strong>Reason:</strong> {appt.reason}
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", marginTop: "12px", borderTop: "1px solid var(--border, #F1F5F9)", paddingTop: "12px" }}>
                  <button
                    type="button"
                    onClick={() => setSelectedAppt(appt)}
                    style={{ flex: 1, padding: "8px 10px", background: "var(--color-subtle-bg, #F1F5F9)", border: "1px solid var(--border, #E2E8F0)", borderRadius: "8px", fontSize: "12px", fontWeight: 600, color: "var(--text, #334155)", cursor: "pointer" }}
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleModalAppt(appt);
                      setNewDate(appt.date);
                      setNewTime(appt.time);
                    }}
                    style={{ flex: 1, padding: "8px 10px", background: "var(--light-blue, #EFF6FF)", border: "1px solid var(--border, #BFDBFE)", borderRadius: "8px", fontSize: "12px", fontWeight: 700, color: "var(--blue, #0B4F8A)", cursor: "pointer" }}
                  >
                    Reschedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelModalAppt(appt)}
                    style={{ padding: "8px 10px", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", fontSize: "12px", fontWeight: 700, color: "#DC2626", cursor: "pointer" }}
                    title="Cancel Appointment"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        pastList.length === 0 ? (
          <div style={{ padding: "40px 20px", textAlign: "center", background: "var(--color-card-bg, #FFFFFF)", borderRadius: "16px", border: "1px dashed var(--border, #CBD5E1)", color: "var(--muted, #64748B)" }}>
            <p>No past medical appointment records found.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "16px" }}>
            {pastList.map(appt => (
              <div
                key={appt.id}
                style={{
                  background: "var(--color-card-bg, #FFFFFF)",
                  border: "1px solid var(--border, #E2E8F0)",
                  borderRadius: "16px",
                  padding: "18px",
                  opacity: appt.status === 'Cancelled' ? 0.75 : 1
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--muted, #64748B)" }}>{appt.id}</span>
                    <h3 style={{ margin: "2px 0", fontSize: "1rem", fontWeight: 800, color: "var(--text, #0F172A)" }}>{appt.doctor}</h3>
                    <span style={{ fontSize: "12px", color: "var(--muted, #64748B)" }}>{appt.specialty}</span>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: "6px",
                      background: appt.status === 'Cancelled' ? '#FEE2E2' : 'var(--color-subtle-bg, #F1F5F9)',
                      color: appt.status === 'Cancelled' ? '#991B1B' : 'var(--muted, #475569)'
                    }}
                  >
                    {appt.status.toUpperCase()}
                  </span>
                </div>

                <p style={{ margin: "6px 0", fontSize: "12px", color: "var(--muted, #64748B)" }}>
                  <strong>Date:</strong> {appt.date} at {appt.time}
                </p>
                <p style={{ margin: "4px 0", fontSize: "12px", color: "var(--text, #334155)" }}>
                  <strong>Reason:</strong> {appt.reason}
                </p>
                {appt.notes && (
                  <p style={{ margin: "6px 0 0 0", fontSize: "12px", color: "var(--muted, #64748B)", fontStyle: "italic" }}>
                    Notes: {appt.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {/* APPOINTMENT DETAILS MODAL */}
      {selectedAppt && (
        <div className="modal-backdrop" onClick={() => setSelectedAppt(null)} style={{ position: "fixed", inset: 0, background: "rgba(15, 30, 50, 0.6)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }}>
          <div style={{ background: "var(--color-card-bg, #FFFFFF)", border: "1px solid var(--border, #E2E8F0)", borderRadius: "18px", width: "100%", maxWidth: "480px", padding: "26px", position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setSelectedAppt(null)} style={{ position: "absolute", top: "16px", right: "16px", background: "none", border: "none", cursor: "pointer", color: "var(--muted, #64748B)" }}>
              <X size={20} />
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
              <div style={{ background: "var(--light-blue, #EFF6FF)", padding: "12px", borderRadius: "12px", color: "var(--blue, #0B4F8A)" }}>
                <Calendar size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: "1.25rem", fontWeight: 800, color: "var(--text, #0F172A)" }}>{selectedAppt.doctor}</h3>
                <span style={{ fontSize: "12px", color: "var(--teal, #00A896)", fontWeight: 700 }}>{selectedAppt.specialty} • {selectedAppt.id}</span>
              </div>
            </div>

            <div style={{ background: "var(--color-subtle-bg, #F8FAFC)", borderRadius: "12px", padding: "16px", marginBottom: "18px", border: "1px solid var(--border, #E2E8F0)", fontSize: "13px", color: "var(--text, #334155)" }}>
              <p style={{ margin: "0 0 8px 0" }}><strong>Scheduled Date:</strong> {selectedAppt.date} at {selectedAppt.time}</p>
              <p style={{ margin: "0 0 8px 0" }}><strong>Clinic Department:</strong> {selectedAppt.department}</p>
              <p style={{ margin: "0 0 8px 0" }}><strong>Reason for Visit:</strong> {selectedAppt.reason}</p>
              <p style={{ margin: "0 0 8px 0" }}><strong>Clinical Notes:</strong> <span style={{ fontStyle: "italic", color: "var(--muted, #64748B)" }}>{selectedAppt.notes || 'None recorded'}</span></p>
              <p style={{ margin: 0 }}><strong>Patient:</strong> {patient?.name} (ID: {patient?.id})</p>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setSelectedAppt(null)} style={{ padding: "8px 18px", background: "#0B4F8A", color: "#FFFFFF", borderRadius: "8px", border: "none", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESCHEDULE MODAL */}
      {rescheduleModalAppt && (
        <div className="modal-backdrop" onClick={() => setRescheduleModalAppt(null)} style={{ position: "fixed", inset: 0, background: "rgba(15, 30, 50, 0.6)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }}>
          <div style={{ background: "var(--color-card-bg, #FFFFFF)", border: "1px solid var(--border, #E2E8F0)", borderRadius: "18px", width: "100%", maxWidth: "440px", padding: "26px", position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setRescheduleModalAppt(null)} style={{ position: "absolute", top: "16px", right: "16px", background: "none", border: "none", cursor: "pointer", color: "var(--muted, #64748B)" }}>
              <X size={20} />
            </button>
            <h3 style={{ margin: "0 0 6px 0", fontSize: "1.2rem", fontWeight: 800, color: "var(--text, #0F172A)" }}>Reschedule Appointment</h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "var(--muted, #64748B)" }}>With {rescheduleModalAppt.doctor} ({rescheduleModalAppt.id})</p>

            <form onSubmit={handleConfirmReschedule} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>New Date *</label>
                <input
                  type="date"
                  required
                  value={newDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setNewDate(e.target.value)}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>New Time *</label>
                <select
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                >
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="11:15 AM">11:15 AM</option>
                  <option value="02:00 PM">02:00 PM</option>
                  <option value="03:30 PM">03:30 PM</option>
                  <option value="04:30 PM">04:30 PM</option>
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button type="button" onClick={() => setRescheduleModalAppt(null)} style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", background: "var(--color-subtle-bg, #FFFFFF)", color: "var(--text, #475569)", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                  Cancel
                </button>
                <button type="submit" style={{ padding: "8px 16px", borderRadius: "8px", border: "none", background: "#0B4F8A", color: "#FFFFFF", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                  Confirm Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {cancelModalAppt && (
        <div className="modal-backdrop" onClick={() => setCancelModalAppt(null)} style={{ position: "fixed", inset: 0, background: "rgba(15, 30, 50, 0.6)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }}>
          <div style={{ background: "var(--color-card-bg, #FFFFFF)", border: "1px solid var(--border, #E2E8F0)", borderRadius: "18px", width: "100%", maxWidth: "420px", padding: "26px", position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: "center", marginBottom: "16px" }}>
              <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#FEE2E2", color: "#DC2626", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: "10px" }}>
                <CalendarX size={26} />
              </div>
              <h3 style={{ margin: "0 0 6px 0", fontSize: "1.2rem", fontWeight: 800, color: "var(--text, #0F172A)" }}>Cancel Appointment?</h3>
              <p style={{ margin: 0, fontSize: "13px", color: "var(--muted, #64748B)" }}>
                Are you sure you want to cancel your visit with <strong>{cancelModalAppt.doctor}</strong> on {cancelModalAppt.date}?
              </p>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button type="button" onClick={() => setCancelModalAppt(null)} style={{ flex: 1, padding: "9px 14px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", background: "var(--color-subtle-bg, #FFFFFF)", color: "var(--text, #475569)", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                Keep Appointment
              </button>
              <button type="button" onClick={handleConfirmCancel} style={{ flex: 1, padding: "9px 14px", borderRadius: "8px", border: "none", background: "#DC2626", color: "#FFFFFF", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOOK NEW APPOINTMENT MODAL */}
      {isBookModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsBookModalOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(15, 30, 50, 0.6)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: "20px" }}>
          <div style={{ background: "var(--color-card-bg, #FFFFFF)", border: "1px solid var(--border, #E2E8F0)", borderRadius: "18px", width: "100%", maxWidth: "480px", padding: "26px", position: "relative" }} onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setIsBookModalOpen(false)} style={{ position: "absolute", top: "16px", right: "16px", background: "none", border: "none", cursor: "pointer", color: "var(--muted, #64748B)" }}>
              <X size={20} />
            </button>
            <h3 style={{ margin: "0 0 6px 0", fontSize: "1.25rem", fontWeight: 800, color: "var(--text, #0F172A)" }}>Book Medical Appointment</h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: "var(--muted, #64748B)" }}>Scheduling visit for Patient <strong>{patient?.name}</strong> (ID: {patient?.id})</p>

            <form onSubmit={handleConfirmBooking} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>Problem / Disease (Auto-Selects Specialist)</label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const disease = DISEASES_CATALOG.find((d) => d.name === e.target.value);
                    if (disease) {
                      const doc = DOCTORS.find((d) => d.name === disease.recommendedDoctor);
                      setBookDoctor(disease.recommendedDoctor);
                      setBookSpecialty(disease.specialty);
                      setBookDepartment(doc?.department || `${disease.specialty} Wing`);
                      setBookReason(`Consultation for ${disease.name}`);
                    }
                  }}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                >
                  <option value="">-- Choose a disease/problem or select doctor below --</option>
                  {DISEASES_CATALOG.map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name} ({d.specialty} — {d.recommendedDoctor})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>Select Doctor *</label>
                <select
                  value={bookDoctor}
                  onChange={(e) => {
                    const docName = e.target.value;
                    setBookDoctor(docName);
                    const matched = DOCTORS.find((d) => d.name === docName);
                    if (matched) {
                      setBookSpecialty(matched.specialty);
                      setBookDepartment(matched.department || `${matched.specialty} Wing`);
                    }
                  }}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                >
                  {DOCTORS.map((doc) => (
                    <option key={doc.name} value={doc.name}>
                      {doc.name} ({doc.specialty})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>Date *</label>
                  <input
                    type="date"
                    required
                    value={bookDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setBookDate(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>Time *</label>
                  <select
                    value={bookTime}
                    onChange={(e) => setBookTime(e.target.value)}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                  >
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:45 AM">11:45 AM</option>
                    <option value="02:15 PM">02:15 PM</option>
                    <option value="03:45 PM">03:45 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text, #334155)", marginBottom: "4px" }}>Reason for Consultation *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Blood pressure review, medication adjustment"
                  value={bookReason}
                  onChange={(e) => setBookReason(e.target.value)}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", fontSize: "13px", boxSizing: "border-box", background: "var(--color-card-bg, #FFFFFF)", color: "var(--text, #0F172A)" }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                <input
                  type="checkbox"
                  id="email-notif-check"
                  checked={sendEmailPrompt}
                  onChange={(e) => setSendEmailPrompt(e.target.checked)}
                />
                <label htmlFor="email-notif-check" style={{ fontSize: "12px", color: "var(--text, #475569)", cursor: "pointer" }}>
                  Send confirmation email notification to configured recipient
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "12px" }}>
                <button type="button" onClick={() => setIsBookModalOpen(false)} style={{ padding: "9px 16px", borderRadius: "8px", border: "1px solid var(--border, #CBD5E1)", background: "var(--color-subtle-bg, #FFFFFF)", color: "var(--text, #475569)", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                  Cancel
                </button>
                <button type="submit" style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: "#0B4F8A", color: "#FFFFFF", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}>
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
