import { createSlice } from '@reduxjs/toolkit';
import {
  getPatientById,
  getActivePatientId,
  toggleMedicationDose as toggleInStore,
  addMedication as addInStore
} from '../../utils/hospitalStore';

const activePatientId = getActivePatientId();
const initialPatient = getPatientById(activePatientId);


const initialState = {
  items: initialPatient?.medications || [],
  filterPeriod: 'All', // 'All' | 'Morning' | 'Noon' | 'Evening' | 'Night'
  status: 'idle',
  error: null,
  addError:null
};

export const medicationsSlice = createSlice({
  name: 'medications',
  initialState,
  reducers: {
    setMedications: (state, action) => {
      state.items = action.payload;
    },
    loadPatientMedications: (state, action) => {
      const patientId = action.payload || getActivePatientId();
      const patient = getPatientById(patientId);
      state.items = patient?.medications || [];
    },
    toggleDose: (state, action) => {
      const { patientId, medId } = action.payload;
      const targetPatientId = patientId || getActivePatientId();
      const existing = state.items.find((m) => m.id === medId);
      if (existing) {
        const nextState = !existing.taken;
        existing.taken = nextState;
        const updated = toggleInStore(targetPatientId, medId, nextState);
        if (updated && typeof updated === 'object') {
          existing.taken = updated.taken;
          existing.takenTime = updated.takenTime;
        }
      }
    },addMedicationItem: (state, action) => {
  const { patientId, medicationData } = action.payload;
  const targetPatientId = patientId || getActivePatientId();

  // Maximum 10 scheduled doses per day
  if (state.items.length >= 10) {
    state.addError =
      'Daily limit reached! A patient can schedule a maximum of 10 doses per day.';
    return;
  }

  state.addError = null;

  const persisted = addInStore(targetPatientId, medicationData);

  if (persisted) {
    state.items.unshift(persisted);
    return;
  }

  const newMed = {
    id: `med_${Date.now()}`,
    taken: false,
    ...medicationData
  };

  state.items.unshift(newMed);
},

clearAddError: (state) => {
  state.addError = null;
}}
});

export const {
  setMedications,
  loadPatientMedications,
  toggleDose,
  addMedicationItem,
  setFilterPeriod,
  clearAddError
} = medicationsSlice.actions;

// Selectors
export const selectAllMedications = (state) => state.medications.items;
export const selectFilterPeriod = (state) => state.medications.filterPeriod;

export const selectFilteredMedications = (state) => {
  const period = state.medications.filterPeriod;
  if (period === 'All') return state.medications.items;
  return state.medications.items.filter((m) => m.period === period);
};

export const selectMedicationAdherence = (state) => {
  const items = state.medications.items;
  if (!items.length) return 0;
  const takenCount = items.filter((m) => m.taken).length;
  return Math.round((takenCount / items.length) * 100);
};
export const selectDailyDoseCount = (state) =>
  state.medications.items.length;

export const selectDailyDoseLimitReached = (state) =>
  state.medications.items.length >= 10;

export const selectMedicationAddError = (state) =>
  state.medications.addError;

export default medicationsSlice.reducer;
