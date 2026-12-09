import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../../utils/api';

export const fetchAppointments = createAsyncThunk(
  'appointments/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const data = await apiRequest('/api/appointments');
      return data.appointments || [];
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load appointments');
    }
  }
);

export const addAppointment = createAsyncThunk(
  'appointments/create',
  async (payload, { rejectWithValue }) => {
    try {
      const appointmentData = payload?.appointmentData || payload;
      const data = await apiRequest('/api/appointments', {
        method: 'POST',
        body: JSON.stringify(appointmentData)
      });
      return data.appointment;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to book appointment');
    }
  }
);

export const rescheduleAppointment = createAsyncThunk(
  'appointments/reschedule',
  async ({ appointmentId, newDate, newTime }, { rejectWithValue }) => {
    try {
      const data = await apiRequest(`/api/appointments/${appointmentId}`, {
        method: 'PUT',
        body: JSON.stringify({
          date: newDate,
          time: newTime,
          status: 'Upcoming'
        })
      });
      return data.appointment;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to reschedule appointment');
    }
  }
);

export const cancelAppointment = createAsyncThunk(
  'appointments/cancel',
  async ({ appointmentId }, { rejectWithValue }) => {
    try {
      const data = await apiRequest(`/api/appointments/${appointmentId}/cancel`, {
        method: 'PUT'
      });
      return data.appointment;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to cancel appointment');
    }
  }
);

export const deleteAppointment = createAsyncThunk(
  'appointments/delete',
  async (appointmentId, { rejectWithValue }) => {
    try {
      await apiRequest(`/api/appointments/${appointmentId}`, { method: 'DELETE' });
      return appointmentId;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to delete appointment');
    }
  }
);

// Backward-compatible alias
export const loadPatientAppointments = fetchAppointments;

const initialState = {
  items: [],
  filter: 'All',
  status: 'idle',
  error: null
};

export const appointmentsSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    setAppointmentFilter: (state, action) => {
      state.filter = action.payload;
    },
    clearAppointments: (state) => {
      state.items = [];
      state.status = 'idle';
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAppointments.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(addAppointment.fulfilled, (state, action) => {
        if (action.payload) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(rescheduleAppointment.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.items.findIndex((a) => a.id === action.payload.id || a._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(cancelAppointment.fulfilled, (state, action) => {
        if (!action.payload) return;
        const idx = state.items.findIndex((a) => a.id === action.payload.id || a._id === action.payload._id);
        if (idx >= 0) state.items[idx] = action.payload;
      })
      .addCase(deleteAppointment.fulfilled, (state, action) => {
        state.items = state.items.filter((a) => a.id !== action.payload && a._id !== action.payload);
      });
  }
});

export const { setAppointmentFilter, clearAppointments } = appointmentsSlice.actions;

// Selectors
export const selectAllAppointments = (state) => state.appointments.items;
export const selectAppointmentsStatus = (state) => state.appointments.status;
export const selectAppointmentsError = (state) => state.appointments.error;
export const selectAppointmentFilter = (state) => state.appointments.filter;

export const selectUpcomingAppointments = (state) =>
  state.appointments.items.filter((a) => a.status === 'Upcoming');

export const selectPastAppointments = (state) =>
  state.appointments.items.filter((a) => a.status === 'Completed' || a.status === 'Past');

export const selectCancelledAppointments = (state) =>
  state.appointments.items.filter((a) => a.status === 'Cancelled');

export const selectFilteredAppointments = (state) => {
  const filter = state.appointments.filter;
  if (filter === 'Upcoming') return state.appointments.items.filter((a) => a.status === 'Upcoming');
  if (filter === 'Past') return state.appointments.items.filter((a) => a.status === 'Completed' || a.status === 'Past');
  if (filter === 'Cancelled') return state.appointments.items.filter((a) => a.status === 'Cancelled');
  return state.appointments.items;
};

export const selectAppointmentStats = (state) => {
  const items = state.appointments.items;
  return {
    total: items.length,
    upcoming: items.filter((a) => a.status === 'Upcoming').length,
    completed: items.filter((a) => a.status === 'Completed' || a.status === 'Past').length,
    cancelled: items.filter((a) => a.status === 'Cancelled').length
  };
};

export default appointmentsSlice.reducer;
