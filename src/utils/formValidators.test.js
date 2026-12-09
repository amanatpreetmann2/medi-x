import { describe, it, expect } from 'vitest';
import {
  validateEmail,
  validateRequired,
  validateMinLength,
  validatePhone,
  validateFutureDate
} from './formValidators';

function findFutureDateWithDay(targetDay) {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  for (let i = 0; i < 14; i++) {
    const iso = d.toISOString().split('T')[0];
    if (new Date(iso).getDay() === targetDay) {
      return iso;
    }
    d.setDate(d.getDate() + 1);
  }
  return '2030-01-08';
}

describe('formValidators', () => {
  describe('validateEmail', () => {
    it('returns error for empty or invalid email', () => {
      expect(validateEmail('')).toBe('Email address is required');
      expect(validateEmail('   ')).toBe('Email address is required');
      expect(validateEmail('not-an-email')).toContain('valid email');
      expect(validateEmail('user@domain')).toContain('valid email');
    });

    it('returns empty string for valid emails', () => {
      expect(validateEmail('kabir.patel@medix.com')).toBe('');
      expect(validateEmail('  ananya@example.org  ')).toBe('');
    });
  });

  describe('validateRequired', () => {
    it('validates null, undefined, and blank strings', () => {
      expect(validateRequired('', 'Doctor')).toBe('Doctor is required');
      expect(validateRequired('   ', 'Doctor')).toBe('Doctor is required');
      expect(validateRequired(null, 'Name')).toBe('Name is required');
      expect(validateRequired('Dr. Sharma', 'Doctor')).toBe('');
    });
  });

  describe('validateMinLength', () => {
    it('enforces minimum trimmed length', () => {
      expect(validateMinLength('a', 2, 'Full Name')).toBe('Full Name must be at least 2 characters');
      expect(validateMinLength('  a ', 2, 'Full Name')).toBe('Full Name must be at least 2 characters');
      expect(validateMinLength('Kabir', 2, 'Full Name')).toBe('');
    });
  });

  describe('validatePhone', () => {
    it('accepts valid phone numbers and rejects invalid formats', () => {
      expect(validatePhone('')).toBe('Phone number is required');
      expect(validatePhone('12345')).toContain('valid phone number');
      expect(validatePhone('(555) 234-5678')).toBe('');
      expect(validatePhone('555-234-5678')).toBe('');
    });
  });

  describe('validateFutureDate', () => {
    it('rejects empty, invalid, past, and Sunday dates, and accepts future Mon-Sat', () => {
      expect(validateFutureDate('')).toBe('Appointment date is required');
      expect(validateFutureDate('not-a-date')).toBe('Invalid date format');
      expect(validateFutureDate('2020-01-15')).toBe('Appointment date cannot be in the past');

      const futureSunday = findFutureDateWithDay(0);
      expect(validateFutureDate(futureSunday)).toContain('closed on Sundays');

      const futureTuesday = findFutureDateWithDay(2);
      expect(validateFutureDate(futureTuesday)).toBe('');
    });
  });
});
