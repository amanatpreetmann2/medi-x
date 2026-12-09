import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../../utils/api';

export const fetchHealthRecords = createAsyncThunk(
  'reports/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const data = await apiRequest('/api/health-records');
      return {
        reports: data.reports || [],
        vitals: data.vitals || [],
        trends: data.trends || { heart: [], bp: [], glucose: [], steps: [] }
      };
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to load health records');
    }
  }
);

export const addHealthRecord = createAsyncThunk(
  'reports/create',
  async (recordData, { rejectWithValue }) => {
    try {
      const data = await apiRequest('/api/health-records', {
        method: 'POST',
        body: JSON.stringify(recordData)
      });
      return data.record;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to save health record');
    }
  }
);

export const deleteHealthRecord = createAsyncThunk(
  'reports/delete',
  async (recordId, { rejectWithValue }) => {
    try {
      await apiRequest(`/api/health-records/${recordId}`, { method: 'DELETE' });
      return recordId;
    } catch (err) {
      return rejectWithValue(err.message || 'Failed to delete health record');
    }
  }
);

// Backward-compatible alias
export const loadPatientReports = fetchHealthRecords;

const initialState = {
  items: [],
  vitals: [],
  trends: {
    heart: [],
    bp: [],
    glucose: [],
    steps: []
  },
  filterCategory: 'All',
  searchQuery: '',
  status: 'idle',
  error: null
};

export const reportsSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    setCategoryFilter: (state, action) => {
      state.filterCategory = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    clearHealthRecords: (state) => {
      state.items = [];
      state.vitals = [];
      state.trends = { heart: [], bp: [], glucose: [], steps: [] };
      state.status = 'idle';
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHealthRecords.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchHealthRecords.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload.reports;
        state.vitals = action.payload.vitals;
        state.trends = action.payload.trends;
      })
      .addCase(fetchHealthRecords.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(addHealthRecord.fulfilled, (state, action) => {
        const rec = action.payload;
        if (!rec) return;
        if (rec.recordType === 'vital') {
          state.vitals.push(rec);
          if (rec.metricType && state.trends[rec.metricType]) {
            const next = [...state.trends[rec.metricType], rec];
            state.trends[rec.metricType] = next.slice(-7);
          }
        } else {
          state.items.unshift(rec);
        }
      })
      .addCase(deleteHealthRecord.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r.id !== action.payload && r._id !== action.payload);
      });
  }
});

export const {
  setCategoryFilter,
  setSearchQuery,
  clearHealthRecords
} = reportsSlice.actions;

// Selectors
export const selectAllReports = (state) => state.reports.items;
export const selectAllVitals = (state) => state.reports.vitals;
export const selectHealthTrends = (state) => state.reports.trends;
export const selectReportsStatus = (state) => state.reports.status;
export const selectReportsError = (state) => state.reports.error;
export const selectReportsFilter = (state) => state.reports.filterCategory;

export const selectFilteredReports = (state) => {
  const { items, filterCategory, searchQuery } = state.reports;
  return items.filter((rep) => {
    const matchesCategory =
      filterCategory === 'All' ||
      rep.category === filterCategory ||
      rep.type === filterCategory;
    const matchesSearch =
      !searchQuery ||
      (rep.title && rep.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (rep.doctor && rep.doctor.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });
};

export default reportsSlice.reducer;
