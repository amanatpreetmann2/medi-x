import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import appointmentsReducer, {
  fetchAppointments,
  addAppointment,
  rescheduleAppointment,
  cancelAppointment,
  deleteAppointment,
  setAppointmentFilter,
  clearAppointments,
  selectFilteredAppointments,
  selectAppointmentStats
} from './appointmentsSlice';
import medicationsReducer, {
  fetchMedications,
  addMedicationItem,
  toggleDose,
  deleteMedication,
  setFilterPeriod,
  clearMedications,
  selectFilteredMedications,
  selectMedicationAdherence,
  selectDailyDoseLimitReached,
  selectMedicationAddError
} from './medicationsSlice';
import reportsReducer, {
  fetchHealthRecords,
  addHealthRecord,
  deleteHealthRecord,
  setCategoryFilter,
  setSearchQuery,
  clearHealthRecords,
  selectFilteredReports
} from './reportsSlice';

function createTestStore() {
  return configureStore({
    reducer: {
      appointments: appointmentsReducer,
      medications: medicationsReducer,
      reports: reportsReducer
    }
  });
}

function mockFetchJson(payload, ok = true, status = 200) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok,
    status,
    headers: { get: () => 'application/json' },
    json: async () => payload
  });
}

describe('Redux slices', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('appointmentsSlice', () => {
    it('fetches, creates, reschedules, cancels, deletes, and computes stats', async () => {
      const store = createTestStore();

      mockFetchJson({
        appointments: [
          { id: 'a1', doctor: 'Dr. Manav Sharma', status: 'Upcoming' },
          { id: 'a2', doctor: 'Dr. Jatin Garg', status: 'Completed' }
        ]
      });
      await store.dispatch(fetchAppointments());

      expect(selectAppointmentStats(store.getState())).toEqual({
        total: 2,
        upcoming: 1,
        completed: 1,
        cancelled: 0
      });

      store.dispatch(setAppointmentFilter('Upcoming'));
      expect(selectFilteredAppointments(store.getState())).toHaveLength(1);

      mockFetchJson({ appointment: { id: 'a3', doctor: 'Dr. Gupta', status: 'Upcoming' } });
      await store.dispatch(addAppointment({ doctor: 'Dr. Gupta' }));
      expect(selectAppointmentStats(store.getState()).total).toBe(3);

      mockFetchJson({ appointment: { id: 'a3', doctor: 'Dr. Gupta', date: '2026-12-20', status: 'Upcoming' } });
      await store.dispatch(rescheduleAppointment({ appointmentId: 'a3', newDate: '2026-12-20', newTime: '11:00 AM' }));

      mockFetchJson({ appointment: { id: 'a3', doctor: 'Dr. Gupta', status: 'Cancelled' } });
      await store.dispatch(cancelAppointment({ appointmentId: 'a3' }));
      expect(selectAppointmentStats(store.getState()).cancelled).toBe(1);

      mockFetchJson({ success: true });
      await store.dispatch(deleteAppointment('a3'));
      expect(selectAppointmentStats(store.getState()).total).toBe(2);

      store.dispatch(clearAppointments());
      expect(selectAppointmentStats(store.getState()).total).toBe(0);
    });
  });

  describe('medicationsSlice', () => {
    it('tracks adherence, toggles doses, and enforces the 10-dose daily limit', async () => {
      const store = createTestStore();

      const nineMeds = Array.from({ length: 9 }, (_, i) => ({
        id: `m${i}`,
        name: `Med ${i}`,
        period: i % 2 === 0 ? 'Morning' : 'Evening',
        taken: i < 5
      }));

      mockFetchJson({ medications: nineMeds });
      await store.dispatch(fetchMedications());

      expect(selectMedicationAdherence(store.getState())).toBe(56);
      expect(selectDailyDoseLimitReached(store.getState())).toBe(false);

      store.dispatch(setFilterPeriod('Morning'));
      expect(selectFilteredMedications(store.getState())).toHaveLength(5);

      // 10th medication succeeds
      mockFetchJson({ medication: { id: 'm9', name: 'Med 9', period: 'Morning', taken: false } });
      await store.dispatch(addMedicationItem({ name: 'Med 9' }));
      expect(selectDailyDoseLimitReached(store.getState())).toBe(true);

      // 11th medication is rejected by the 10-dose limit without calling API
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      fetchSpy.mockClear();
      await store.dispatch(addMedicationItem({ name: 'Med 10' }));
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(selectMedicationAddError(store.getState())).toContain('maximum of 10 doses');

      mockFetchJson({ medication: { id: 'm9', name: 'Med 9', period: 'Morning', taken: true } });
      await store.dispatch(toggleDose('m9'));

      mockFetchJson({ success: true });
      await store.dispatch(deleteMedication('m9'));
      expect(selectDailyDoseLimitReached(store.getState())).toBe(false);

      store.dispatch(clearMedications());
      expect(selectMedicationAdherence(store.getState())).toBe(0);
    });
  });

  describe('reportsSlice', () => {
    it('fetches, filters by category/search, adds reports & vitals, and deletes', async () => {
      const store = createTestStore();

      mockFetchJson({
        reports: [
          { id: 'r1', title: 'Lipid Panel', category: 'Blood Work', doctor: 'Dr. Sharma' },
          { id: 'r2', title: 'Chest X-Ray', category: 'Imaging', doctor: 'Dr. Garg' }
        ],
        vitals: [{ id: 'v1', metricType: 'heart', value: 72 }],
        trends: { heart: [{ value: 72 }], bp: [], glucose: [], steps: [] }
      });

      await store.dispatch(fetchHealthRecords());

      store.dispatch(setCategoryFilter('Blood Work'));
      expect(selectFilteredReports(store.getState())).toHaveLength(1);

      store.dispatch(setCategoryFilter('All'));
      store.dispatch(setSearchQuery('x-ray'));
      expect(selectFilteredReports(store.getState())).toHaveLength(1);

      mockFetchJson({ record: { id: 'r3', title: 'CBC', category: 'Blood Work', doctor: 'Dr. Sharma' } });
      await store.dispatch(addHealthRecord({ title: 'CBC', category: 'Blood Work' }));

      mockFetchJson({ record: { id: 'v2', recordType: 'vital', metricType: 'heart', value: 75 } });
      await store.dispatch(addHealthRecord({ recordType: 'vital', metricType: 'heart', value: 75 }));
      expect(store.getState().reports.trends.heart).toHaveLength(2);

      mockFetchJson({ success: true });
      await store.dispatch(deleteHealthRecord('r3'));
      store.dispatch(clearHealthRecords());
      expect(store.getState().reports.items).toHaveLength(0);
    });
  });
});
