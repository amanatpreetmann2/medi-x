import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import DoctorProfileModal from "../components/DoctorProfileModal";
import { DOCTORS, DOCTOR_SPECIALTIES } from "../data/doctors";

import {
  Calendar,
  HeartPulse,
  Star,
  Stethoscope,
  Video,
  X
} from "lucide-react";
import PageHeader from "../components/PageHeader";

function Doctors({ onOpenBookAppointment, showToast }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  const [selectedSpecialty, setSelectedSpecialty] = useState("All Specialties");
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const specialties = [
    "All Specialties",
    ...DOCTOR_SPECIALTIES
  ];

  const doctors = DOCTORS;

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSpecialty =
      selectedSpecialty === "All Specialties" ||
      doc.specialty.toLowerCase() === selectedSpecialty.toLowerCase();
    const q = urlQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      doc.name.toLowerCase().includes(q) ||
      doc.specialty.toLowerCase().includes(q) ||
      doc.location.toLowerCase().includes(q) ||
      doc.description.toLowerCase().includes(q) ||
      (doc.treats || []).some((item) => item.toLowerCase().includes(q));
    return matchesSpecialty && matchesQuery;
  });

  const handleOpenProfile = (doc) => {
    setSelectedDoctor(doc);
    setIsProfileModalOpen(true);
  };

  const handleBookDoctor = (doc) => {
    if (onOpenBookAppointment) {
      onOpenBookAppointment(doc?.name || "Doctor");
    } else {
      const params = new URLSearchParams({
        book: "1",
        doctor: doc?.name || DOCTORS[0].name,
        specialty: doc?.specialty || DOCTORS[0].specialty
      });
      navigate(`/appointments?${params.toString()}`);
    }
  };

  return (
    <main className="content">
      <PageHeader
        badge="Medical Staff Directory"
        badgeIcon={Stethoscope}
        title="Find a Specialist"
        subtitle="Browse our network of healthcare professionals. Filter by specialty, availability and patient ratings."
      />

      <div className="specialty-buttons">
        {specialties.map((spec) => (
          <button
            key={spec}
            className={selectedSpecialty === spec ? "specialty-active" : ""}
            onClick={() => setSelectedSpecialty(spec)}
          >
            {spec}
          </button>
        ))}
        {urlQuery && (
          <button
            type="button"
            className="search-filter-chip"
            onClick={() => setSearchParams({})}
            title="Clear doctor search filter"
          >
            <span>Filtered: &ldquo;{urlQuery}&rdquo;</span>
            <X size={14} />
          </button>
        )}
      </div>


      <div className="doctors-layout">

        {filteredDoctors.map(
          (doctor) => (

            <div
              className="doctor-card"
              key={doctor.name}
            >

              <div className="doctor-header">

                <div className="doctor-photo">
                  {doctor.initials}
                </div>

                <div className="doctor-title">

                  <strong>
                    {doctor.name}
                  </strong>

                  <span>
                    {doctor.specialty}
                  </span>

                </div>

                <div className="rating">

                  <Star
                    size={13}
                    fill="currentColor"
                  />

                  {doctor.rating}

                </div>

              </div>


              <p className="doctor-description">
                {doctor.description}
              </p>

              {doctor.treats?.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
                  {doctor.treats.map((condition) => (
                    <span
                      key={condition}
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: "999px",
                        background: "var(--light-blue, #EFF6FF)",
                        color: "var(--blue, #0B4F8A)",
                        border: "1px solid var(--border, #BFDBFE)"
                      }}
                    >
                      {condition}
                    </span>
                  ))}
                </div>
              )}


              <div className="doctor-info-row">

                <div>

                  <Calendar size={15} />

                  <span>

                    <small>
                      Next
                    </small>

                    {doctor.next}

                  </span>

                </div>


                <div>

                  <Stethoscope size={15} />

                  <span>
                    {doctor.location}
                  </span>

                </div>

              </div>


              <div className="doctor-card-buttons">

                <button 
                  className="profile-btn"
                  onClick={() => handleOpenProfile(doctor)}
                >
                  View Profile
                </button>

                <button 
                  className="book-now-btn"
                  onClick={() => handleBookDoctor(doctor)}
                >
                  Book Now
                </button>

              </div>

            </div>

          )
        )}


        <div className="urgent-care">

          <div className="urgent-icon">
            <HeartPulse size={30} />
          </div>

          <h2>
            Need Urgent Care?
          </h2>

          <p>
            Skip the wait and connect with an
            on-call physician immediately.
          </p>

          <button
            onClick={() => {
              if (showToast) {
                showToast("Connecting with on-call urgent care telehealth physician... Estimated queue: 1 min", "info");
              }
            }}
          >

            <Video size={16} />

            Start Virtual Visit

          </button>

        </div>

      </div>

      {/* Interactive Doctor Profile Modal */}
      <DoctorProfileModal
        doctor={selectedDoctor}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onBookNow={(doc) => handleBookDoctor(doc)}
      />

    </main>
  );
}

export default Doctors;