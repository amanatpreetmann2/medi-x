import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import appointmentsReducer from './store/slices/appointmentsSlice';
import medicationsReducer from './store/slices/medicationsSlice';
import reportsReducer from './store/slices/reportsSlice';
import App from './App';
import { setAuthToken } from './utils/api';
import { setStoredAuth } from './utils/authStorage';

function createStore() {
  return configureStore({
    reducer: {
      appointments: appointmentsReducer,
      medications: medicationsReducer,
      reports: reportsReducer
    }
  });
}

describe('App integration & lazy routing', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    window.history.pushState({}, '', '/');
  });

  it('redirects unauthenticated root requests to lazy-loaded Login page', async () => {
    render(
      <Provider store={createStore()}>
        <App />
      </Provider>
    );

    expect(await screen.findByText(/Welcome back/i)).toBeInTheDocument();
    expect(screen.getByText(/College Evaluation: 3 Demo Patients/i)).toBeInTheDocument();
  });

  it('renders authenticated Dashboard with patient data from API', async () => {
    setAuthToken('jwt-demo');
    setStoredAuth({
      id: 'MX-1001',
      patientId: 'MX-1001',
      name: 'Kabir Patel',
      email: 'kabir.patel@medix.com',
      age: 45,
      bloodGroup: 'B+'
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).includes('/api/auth/me')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            user: {
              id: 'MX-1001',
              patientId: 'MX-1001',
              name: 'Kabir Patel',
              email: 'kabir.patel@medix.com',
              age: 45,
              bloodGroup: 'B+'
            }
          })
        };
      }
      if (String(url).includes('/api/appointments')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            appointments: [
              { id: 'APT-1001', doctor: 'Dr. Manav Sharma', specialty: 'Cardiology', date: '2026-11-04', time: '10:00 AM', status: 'Upcoming' }
            ]
          })
        };
      }
      if (String(url).includes('/api/medicines')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            medications: [
              { id: 'med_101', name: 'Lisinopril', dosage: '10mg', period: 'Morning', time: '8:00 AM', taken: true }
            ]
          })
        };
      }
      if (String(url).includes('/api/health-records')) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({
            reports: [{ id: 'rep_1', title: 'Lipid Panel', category: 'Blood Work', date: 'Oct 2026', status: 'NORMAL' }],
            vitals: [],
            trends: { heart: [], bp: [], glucose: [], steps: [] }
          })
        };
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({})
      };
    });

    window.history.pushState({}, '', '/dashboard');
    render(
      <Provider store={createStore()}>
        <App />
      </Provider>
    );

    expect(await screen.findByRole('heading', { name: /Welcome Back, Kabir Patel/i })).toBeInTheDocument();
    expect(await screen.findByText('Lipid Panel')).toBeInTheDocument();
  });

  it('renders 404 NotFound page for unknown routes', async () => {
    window.history.pushState({}, '', '/non-existent-route');
    render(
      <Provider store={createStore()}>
        <App />
      </Provider>
    );

    expect(await screen.findByText(/404/i)).toBeInTheDocument();
  });
});
