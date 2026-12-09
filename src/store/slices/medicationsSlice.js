import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../../utils/api';

export const fetchMedications = createAsyncThunk(
  'medications/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const data = await apiRequest('/api/medicines');
      return data.medications || [];
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load medications');
    }
  }
);

export const addMedicationItem = createAsyncThunk(
  'medications/create',
  async (payload, { getState, rejectWithValue }) => {
    const items = getState()?.medications?.items || [];
    if (items.length >= 10) {
      return rejectWithValue(
        'Daily limit reached! A patient can schedule a maximum of 10 doses per day.'
      );
    }

    try {
      const medicationData = payload?.medicationData || payload;
      const data = await apiRequest('/api/medicines', {
        method: 'POST',
        body: JSON.stringify(medicationData)
      });
      return data.medication;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to add medication');
    }
  }
);

export const toggleDose = createAsyncThunk(
  'medications/toggleDose',
  async (payload, { rejectWithValue }) => {
    try {
      const medId = typeof payload === 'object' ? payload.medId : payload;
      const data = await apiRequest(`/api/medicines/${medId}/toggle`, {
        method: 'PATCH'
      });
      return data.medication;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to update medication dose');
    }
  }
);

export const deleteMedication = createAsyncThunk(
  'medications/delete',
  async (medId, { rejectWithValue }) => {
    try {
      await apiRequest(`/api/medicines/${medId}`, { method: 'DELETE' });
      return medId;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to delete medication');
    }
  }
);

// Backward-compatible alias
export const loadPatientMedications = fetchMedications;

const initialState = {
  items: [],
  filterPeriod: 'All',
  status: 'idle',
  error: null,
  addError: null
};

export const medicationsSlice = createSlice({
  name: 'medications',
  initialState,
  reducers: {
    setFilterPeriod: (state, action) => {
      state.filterPeriod = action.payload;
    },
    clearAddError: (state) => {
      state.addError = null;
    },
    clearMedications: (state) => {
      state.items = [];
      state.status = 'idle';
      state.error = null;
      state.addError = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMedications.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchMedications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchMedications.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(addMedicationItem.pending, (state) => {
        state.addError = null;
      })
      .addCase(addMedicationItem.fulfilled, (state, action) => {
        state.addError = null;
        if (action.payload) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(addMedicationItem.rejected, (state, action) => {
        state.addError = action.payload || 'Failed to add medication';
      })
      .addCase(toggleDose.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.items.findIndex(
          (m) => m.id === action.payload.id || m._id === action.payload._id
        );
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteMedication.fulfilled, (state, action) => {
        state.items = state.items.filter(
          (m) => m.id !== action.payload && m._id !== action.payload
        );
      });
  }
});

export const { setFilterPeriod, clearAddError, clearMedications } = medicationsSlice.actions;

// Selectors
export const selectAllMedications = (state) => state.medications.items;
export const selectMedicationsStatus = (state) => state.medications.status;
export const selectMedicationsError = (state) => state.medications.error;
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

export const selectDailyDoseCount = (state) => state.medications.items.length;

export const selectDailyDoseLimitReached = (state) =>
  state.medications.items.length >= 10;

export const selectMedicationAddError = (state) => state.medications.addError;

export default medicationsSlice.reducer;
