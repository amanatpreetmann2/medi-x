import { describe, it, expect, beforeEach } from 'vitest';
import {
  isValidEmail,
  getStoredAuth,
  setStoredAuth,
  clearStoredAuth,
  getRememberedCredentials,
  saveRememberedCredentials
} from './authStorage';

describe('authStorage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('validates email formats accurately', () => {
    expect(isValidEmail('patient@medix.com')).toBe(true);
    expect(isValidEmail('  rahul.mehta@medix.com  ')).toBe(true);
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail(null)).toBe(false);
    expect(isValidEmail('invalid@')).toBe(false);
    expect(isValidEmail('missingdomain.com')).toBe(false);
  });

  it('stores, reads, and clears auth session safely', () => {
    expect(getStoredAuth()).toEqual({ isLoggedIn: false, user: null });

    const user = { id: 'MX-1001', name: 'Kabir Patel', email: 'kabir.patel@medix.com' };
    setStoredAuth(user);

    const stored = getStoredAuth();
    expect(stored.isLoggedIn).toBe(true);
    expect(stored.user).toEqual(user);

    clearStoredAuth();
    expect(getStoredAuth()).toEqual({ isLoggedIn: false, user: null });
  });

  it('handles corrupted stored auth JSON gracefully', () => {
    localStorage.setItem('medix_auth_session', '{bad-json');
    expect(getStoredAuth()).toEqual({ isLoggedIn: false, user: null });
  });

  it('remembers email without storing passwords and strips legacy stored password', () => {
    saveRememberedCredentials({ email: '  kabir@medix.com ', rememberMe: true });
    expect(getRememberedCredentials()).toEqual({
      email: 'kabir@medix.com',
      password: '',
      rememberMe: true
    });

    // Simulate legacy record with plain-text password
    localStorage.setItem(
      'medix_remembered_credentials',
      JSON.stringify({ email: 'legacy@medix.com', password: 'secret', rememberMe: true })
    );
    const cleaned = getRememberedCredentials();
    expect(cleaned).toEqual({ email: 'legacy@medix.com', password: '', rememberMe: true });
    expect(JSON.parse(localStorage.getItem('medix_remembered_credentials')).password).toBeUndefined();

    saveRememberedCredentials({ email: 'kabir@medix.com', rememberMe: false });
    expect(getRememberedCredentials()).toEqual({ email: '', password: '', rememberMe: true });
  });
});
