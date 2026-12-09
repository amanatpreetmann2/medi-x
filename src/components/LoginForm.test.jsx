import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginForm from './LoginForm';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { saveRememberedCredentials } from '../utils/authStorage';

function renderLoginForm(props = {}) {
  return render(
    <AuthProvider>
      <ToastProvider>
        <LoginForm onLoginSuccess={vi.fn()} onOpenForgotPassword={vi.fn()} {...props} />
      </ToastProvider>
    </AuthProvider>
  );
}

describe('LoginForm', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('validates email, password length, and sign-up fields inline', async () => {
    const user = userEvent.setup();
    renderLoginForm();

    // Empty email
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter an email address.');

    // Invalid email
    await user.type(screen.getByLabelText('Email address'), 'bad-email');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/valid email address/i);

    // Short password
    await user.clear(screen.getByLabelText('Email address'));
    await user.type(screen.getByLabelText('Email address'), 'kabir.patel@medix.com');
    await user.type(screen.getByLabelText('Password'), '123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Password must be at least 6 characters.');

    // Sign-up mode validation (short name & mismatched passwords)
    await user.click(screen.getByRole('button', { name: /Create account/i }));
    await user.type(screen.getByLabelText('Full Name'), 'A');
    await user.clear(screen.getByLabelText('Password'));
    await user.type(screen.getByLabelText('Password'), 'Secret@123');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 2 characters/i);

    await user.clear(screen.getByLabelText('Full Name'));
    await user.type(screen.getByLabelText('Full Name'), 'Maya Lin');
    await user.type(screen.getByLabelText('Confirm Password'), 'Different@123');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match.');
  });

  it('fills demo patient credentials and signs in via API', async () => {
    const user = userEvent.setup();
    const onLoginSuccess = vi.fn();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({
        token: 'jwt-token-kabir',
        user: { id: 'MX-1001', name: 'Kabir Patel', email: 'kabir.patel@medix.com' }
      })
    });

    renderLoginForm({ onLoginSuccess });

    await user.click(screen.getByRole('button', { name: /1\. Kabir Patel/i }));
    expect(screen.getByLabelText('Email address')).toHaveValue('kabir.patel@medix.com');
    expect(screen.getByLabelText('Password')).toHaveValue('MedixPatient2026!');

    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(onLoginSuccess).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Kabir Patel', email: 'kabir.patel@medix.com' })
      );
    });
  });

  it('displays server authentication errors and allows clearing remembered email', async () => {
    const user = userEvent.setup();
    saveRememberedCredentials({ email: 'ananya.singh@medix.com', rememberMe: true });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ message: 'Invalid email or password' })
    });

    renderLoginForm();

    expect(screen.getByText('Remembered credentials loaded')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveValue('ananya.singh@medix.com');

    await user.type(screen.getByLabelText('Password'), 'WrongPass123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Email address')).toHaveValue('');
  });
});
