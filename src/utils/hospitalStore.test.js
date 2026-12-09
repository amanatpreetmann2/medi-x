import { describe, it, expect, beforeEach } from 'vitest';
import {
  getAllPatients,
  getPatientById,
  bookAppointment,
  getEmailRecipients,
  getEmailLogs,
  logEmailDelivery,
  resetToDemoDefaults
} from './hospitalStore';

describe('hospitalStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('seeds default evaluation patients and retrieves by ID', () => {
    const patients = getAllPatients();
    expect(patients).toHaveLength(3);
    expect(patients.map((p) => p.name)).toEqual([
      'Kabir Patel',
      'Ananya Singh',
      'Rahul Mehta'
    ]);

    expect(getPatientById('MX-1002').name).toBe('Ananya Singh');
    // Falls back to first patient if ID does not exist
    expect(getPatientById('MX-UNKNOWN').id).toBe('MX-1001');
  });

  it('books an appointment only for the target patient and persists it', () => {
    const created = bookAppointment('MX-1002', {
      doctor: 'Dr. Jatin Garg',
      specialty: 'Endocrinology',
      date: '2026-12-18',
      time: '02:30 PM',
      reason: 'Lab review'
    });

    expect(created).not.toBeNull();
    expect(created.status).toBe('Upcoming');

    expect(getPatientById('MX-1002').appointments).toHaveLength(2);
    expect(getPatientById('MX-1001').appointments).toHaveLength(1);
    expect(bookAppointment('MX-9999', { doctor: 'Dr. X' })).toBeNull();
  });

  it('manages email recipients, delivery logs, and demo reset', () => {
    const recipients = getEmailRecipients();
    expect(recipients.length).toBeGreaterThanOrEqual(3);

    const entry = logEmailDelivery({
      to: 'evaluator@university.edu',
      subject: 'Appointment Confirmation'
    });
    expect(entry.status).toBe('Delivered');
    expect(getEmailLogs()).toHaveLength(1);

    resetToDemoDefaults();
    expect(getEmailLogs()).toHaveLength(0);
    expect(getPatientById('MX-1002').appointments).toHaveLength(1);
  });
});
