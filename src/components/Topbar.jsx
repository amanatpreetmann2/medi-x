import React, { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import MedixLogo from "./MedixLogo";
import DarkModeToggle from "./DarkModeToggle";
import DemoSwitcher from "./DemoSwitcher";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { fetchAppointments, selectAllAppointments } from "../store/slices/appointmentsSlice";
import { fetchMedications, selectAllMedications } from "../store/slices/medicationsSlice";
import { fetchHealthRecords, selectAllReports, setSearchQuery as setReportsSearchQuery } from "../store/slices/reportsSlice";
import { DOCTORS } from "../data/doctors";
import {
  Bell,
  Calendar,
  FileText,
  Menu,
  Pill,
  Search,
  Settings,
  Stethoscope,
  Compass,
  X
} from "lucide-react";

const PORTAL_PAGES = [
  { id: "page-dashboard", title: "Dashboard", subtitle: "Health overview, vitals & upcoming schedule", to: "/dashboard", keywords: "home overview vitals summary" },
  { id: "page-appointments", title: "My Appointments", subtitle: "Upcoming visits, rescheduling & booking", to: "/appointments", keywords: "visits schedule doctor booking" },
  { id: "page-reports", title: "My Health Records", subtitle: "Lab results, imaging & diagnostic reports", to: "/reports", keywords: "labs blood work xray records diagnostics" },
  { id: "page-medications", title: "My Medicines", subtitle: "Daily prescriptions & dose tracker", to: "/medications", keywords: "pills drugs prescriptions doses" },
  { id: "page-doctors", title: "Find a Specialist", subtitle: "Browse doctors by specialty & availability", to: "/doctors", keywords: "physicians specialists cardiology neurology pediatrics orthopedics" },
  { id: "page-notifications", title: "Notifications", subtitle: "Alerts, appointment & medication reminders", to: "/notifications", keywords: "alerts reminders messages" },
  { id: "page-email", title: "Email Notifications", subtitle: "Configure email recipients & delivery logs", to: "/email-notifications", keywords: "mail recipients alerts" },
  { id: "page-profile", title: "My Profile", subtitle: "Personal details, allergies & emergency contact", to: "/profile", keywords: "account allergy blood group contact" },
  { id: "page-settings", title: "Settings", subtitle: "Theme, security & portal preferences", to: "/settings", keywords: "preferences password theme" },
  { id: "page-support", title: "Support & Help", subtitle: "Contact care support & FAQs", to: "/support", keywords: "help faq contact" }
];

function Topbar() {
  const { user, switchPatient } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const appointments = useSelector(selectAllAppointments);
  const medications = useSelector(selectAllMedications);
  const reports = useSelector(selectAllReports);

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchRef = useRef(null);
  const inputRef = useRef(null);

  const displayName = user?.name || user?.email || "User";
  const patientId = user?.patientId || user?.id || "MX-1001";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results = [];

    reports.forEach((rep) => {
      const haystack = `${rep.title || ""} ${rep.category || ""} ${rep.doctor || ""} ${rep.status || ""} ${rep.date || ""} ${rep.summary || ""}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({
          key: `rep-${rep.id || rep.title}`,
          group: "Health Records",
          title: rep.title,
          subtitle: `${rep.category || "Report"} • ${rep.doctor || "Lab"} • ${rep.date || ""}`,
          badge: rep.status || "RECORD",
          icon: FileText,
          action: () => {
            dispatch(setReportsSearchQuery(rep.title || query.trim()));
            navigate("/reports");
          }
        });
      }
    });

    medications.forEach((med) => {
      const haystack = `${med.name || ""} ${med.dosage || ""} ${med.purpose || ""} ${med.doctor || ""} ${med.period || ""} ${med.rxNumber || ""}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({
          key: `med-${med.id || med.name}`,
          group: "Medications",
          title: `${med.name}${med.dosage ? ` (${med.dosage})` : ""}`,
          subtitle: `${med.period || "Daily"} • ${med.time || ""} • ${med.purpose || med.doctor || ""}`,
          badge: med.taken ? "TAKEN" : "PENDING",
          icon: Pill,
          action: () => navigate(`/medications?q=${encodeURIComponent(med.name)}`)
        });
      }
    });

    appointments.forEach((appt) => {
      const haystack = `${appt.doctor || ""} ${appt.specialty || ""} ${appt.reason || ""} ${appt.department || ""} ${appt.date || ""} ${appt.status || ""} ${appt.visitType || ""}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({
          key: `appt-${appt.id || appt.date}-${appt.doctor}`,
          group: "Appointments",
          title: `${appt.doctor} — ${appt.specialty || "Visit"}`,
          subtitle: `${appt.date || ""} ${appt.time ? `at ${appt.time}` : ""} • ${appt.reason || appt.department || ""}`,
          badge: appt.status || "Scheduled",
          icon: Calendar,
          action: () => navigate(`/appointments?q=${encodeURIComponent(appt.doctor || appt.reason || "")}`)
        });
      }
    });

    DOCTORS.forEach((doc) => {
      const haystack = `${doc.name} ${doc.specialty} ${doc.location} ${doc.description} ${(doc.treats || []).join(" ")}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({
          key: `doc-${doc.name}`,
          group: "Specialists",
          title: doc.name,
          subtitle: `${doc.specialty} • ${doc.location} • Next: ${doc.next}`,
          badge: `★ ${doc.rating}`,
          icon: Stethoscope,
          action: () => navigate(`/doctors?q=${encodeURIComponent(doc.name)}`)
        });
      }
    });

    PORTAL_PAGES.forEach((page) => {
      const haystack = `${page.title} ${page.subtitle} ${page.keywords}`.toLowerCase();
      if (haystack.includes(q)) {
        results.push({
          key: page.id,
          group: "Pages",
          title: page.title,
          subtitle: page.subtitle,
          badge: "Go to",
          icon: Compass,
          action: () => navigate(page.to)
        });
      }
    });

    return results.slice(0, 10);
  }, [query, reports, medications, appointments, dispatch, navigate]);

  const handleSelectResult = (item) => {
    item.action();
    setIsOpen(false);
    setQuery("");
    setActiveIndex(0);
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "Enter") && query.trim()) {
      setIsOpen(true);
    }

    if (e.key === "Escape") {
      setIsOpen(false);
      e.currentTarget.blur();
      return;
    }

    if (!searchResults.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = searchResults[activeIndex] || searchResults[0];
      if (target) {
        handleSelectResult(target);
        e.currentTarget.blur();
      }
    }
  };
  
  // Calculate clean 2-letter initials
  const initials = (() => {
    if (user?.name) {
      const parts = user.name.trim().split(/\s+/);
      if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
      }
      return user.name.slice(0, 2).toUpperCase();
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase();
    }
    return "MX";
  })();

  const handlePatientSwitch = async (patient) => {
    try {
      const switched = await switchPatient(patient);
      if (switched) {
        dispatch(fetchAppointments());
        dispatch(fetchMedications());
        dispatch(fetchHealthRecords());
        showToast(`Switched active patient to ${switched.name}`, "success");
      }
    } catch (err) {
      showToast(err.message || "Could not switch demo patient", "error");
    }
  };

  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Toggle navigation">
        <Menu size={22} />
      </button>

      <div
        className="topbar-brand"
        onClick={() => navigate("/dashboard")}
        style={{ cursor: "pointer" }}
        title="Medix Home"
      >
        <MedixLogo size={44} showText={true} />
      </div>

      <div className="top-search" ref={searchRef}>
        <Search size={18} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => {
            if (query.trim()) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search records, medications, appointments..."
          aria-label="Search records, medications, appointments"
          aria-expanded={isOpen && query.trim().length > 0}
        />
        {query && (
          <button
            type="button"
            className="top-search-clear"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <X size={15} />
          </button>
        )}

        {isOpen && query.trim().length > 0 && (
          <div className="top-search-dropdown" role="listbox">
            {searchResults.length > 0 ? (
              searchResults.map((item, idx) => {
                const IconComp = item.icon;
                const showGroupHeader =
                  idx === 0 || searchResults[idx - 1].group !== item.group;
                return (
                  <React.Fragment key={item.key}>
                    {showGroupHeader && (
                      <div className="top-search-group-label">{item.group}</div>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      className={`top-search-result ${idx === activeIndex ? "active" : ""}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectResult(item)}
                    >
                      <span className="top-search-result-icon">
                        <IconComp size={16} />
                      </span>
                      <span className="top-search-result-text">
                        <strong>{item.title}</strong>
                        <small>{item.subtitle}</small>
                      </span>
                      <span className="top-search-result-badge">{item.badge}</span>
                    </button>
                  </React.Fragment>
                );
              })
            ) : (
              <div className="top-search-empty">
                <strong>No matches for &ldquo;{query.trim()}&rdquo;</strong>
                <small>Try searching a medication, report, doctor, or appointment.</small>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        {/* Convenient Demo Patient Switcher for Presentation */}
        <DemoSwitcher
          currentPatientId={patientId}
          currentUserName={displayName}
          onSwitchPatient={handlePatientSwitch}
        />

        {/* Dark / Light Theme Toggle Switch powered by ThemeContext */}
        <DarkModeToggle />

        <button
          className="topbar-icon"
          title="Notifications & Reminders"
          onClick={() => navigate("/notifications")}
        >
          <Bell size={20} />
        </button>

        <button
          className="topbar-icon"
          title="Account Settings"
          onClick={() => navigate("/settings")}
        >
          <Settings size={20} />
        </button>

        <div
          className="top-avatar"
          title={`${displayName} (${user?.email || 'Logged In'})`}
          onClick={() => navigate("/profile")}
          style={{ cursor: 'pointer', overflow: 'hidden' }}
        >
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={displayName}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            initials
          )}
        </div>
      </div>
    </header>
  );
}

export default Topbar;