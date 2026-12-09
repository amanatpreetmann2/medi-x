import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import Footer from '../components/Footer';
import Breadcrumbs from '../components/Breadcrumbs';
import BookAppointmentModal from '../components/BookAppointmentModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDispatch } from 'react-redux';
import { addAppointment, fetchAppointments } from '../store/slices/appointmentsSlice';
import { fetchMedications } from '../store/slices/medicationsSlice';
import { fetchHealthRecords } from '../store/slices/reportsSlice';

export default function AppLayout() {
  const { user, isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const dispatch = useDispatch();
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);

  const userKey = user?._id || user?.patientId || user?.id;

  // Sync Redux slices from MongoDB whenever authenticated patient changes
  useEffect(() => {
    if (isLoggedIn && userKey) {
      dispatch(fetchMedications());
      dispatch(fetchAppointments());
      dispatch(fetchHealthRecords());
    }
  }, [isLoggedIn, userKey, dispatch]);

  const handleConfirmBooking = async (appointmentData) => {
    try {
      await dispatch(addAppointment({ appointmentData })).unwrap();
      showToast(`Appointment scheduled with ${appointmentData.doctor}!`, 'success');
    } catch (err) {
      showToast(err || 'Failed to book appointment', 'error');
    }
  };

  return (
    <div className="app">
      {/* Sidebar with Navigation Links */}
      <Sidebar onOpenBookAppointment={() => setIsBookModalOpen(true)} />

      {/* Main Content Area */}
      <div className="main-area">
        <Topbar />
        <Breadcrumbs />

        <div className="page-outlet-container" style={{ flex: 1 }}>
          <Outlet />
        </div>

        <Footer />
      </div>

      {/* Global Book Appointment Modal */}
      <BookAppointmentModal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        onConfirm={handleConfirmBooking}
      />
    </div>
  );
}
