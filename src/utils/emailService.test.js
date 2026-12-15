import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEmailLogs } from './hospitalStore';
import { setAuthToken } from './api';
import { sendEmailNotification } from './emailService';

const patient = {
  id: 'MX-DEMO-1',
  name: 'Demo Patient',
  email: 'demo@example.com',
  age: 30,
  bloodGroup: 'B+',
  vitals: { bp: '120/80 mmHg', pulse: '72 bpm' },
  knownAllergies: [],
  chronicConditions: []
};

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => body
  };
}

describe('sendEmailNotification', () => {
  beforeEach(() => {
    localStorage.clear();
    setAuthToken('demo-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('records the old demo_logged response locally without claiming an email was sent', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      success: true,
      mode: 'demo_logged',
      message: 'No SMTP configured'
    })));

    const result = await sendEmailNotification({
      type: 'appointment_confirmation',
      patient,
      recipient: { name: patient.name, email: patient.email }
    });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('demo_outbox');
    expect(result.message).toMatch(/no email was sent/i);
    expect(getEmailLogs()[0].status).toBe('Demo only (not sent)');
  });

  it('reports an unconfigured SMTP server as a failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      success: false,
      mode: 'smtp_unconfigured',
      message: 'SMTP is not configured. No email was sent.'
    }, 503)));

    const result = await sendEmailNotification({
      type: 'appointment_confirmation',
      patient,
      recipient: { name: patient.name, email: patient.email }
    });

    expect(result.success).toBe(false);
    expect(result.mode).toBe('smtp_unconfigured');
    expect(result.message).toMatch(/No email was sent/);
    expect(getEmailLogs()[0].status).toBe('Failed');
  });

  it('reports success only after the backend confirms live SMTP', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({
      success: true,
      mode: 'live_smtp',
      messageId: 'smtp-message-1',
      message: 'Accepted by SMTP'
    })));

    const result = await sendEmailNotification({
      type: 'appointment_confirmation',
      patient,
      recipient: { name: patient.name, email: patient.email }
    });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('live_smtp');
    expect(getEmailLogs()[0].status).toBe('Sent via SMTP');
  });

  it('does not claim delivery when the backend cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    const result = await sendEmailNotification({
      type: 'appointment_confirmation',
      patient,
      recipient: { name: patient.name, email: patient.email }
    });

    expect(result.success).toBe(false);
    expect(result.mode).toBe('smtp_unavailable');
    expect(getEmailLogs()[0].status).toBe('Failed');
  });
});
