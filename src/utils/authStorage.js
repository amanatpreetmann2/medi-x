/**
 * Medix Healthcare Portal - Client Session & Email Storage Helpers
 */

const STORAGE_KEY_AUTH = 'medix_auth_session';
const STORAGE_KEY_REMEMBER = 'medix_remembered_credentials';

export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const regex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return regex.test(email.trim());
}

export function getStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AUTH);
    if (!raw) return { isLoggedIn: false, user: null };
    const parsed = JSON.parse(raw);
    if (parsed?.isLoggedIn && parsed.user) return parsed;
    return { isLoggedIn: false, user: null };
  } catch {
    return { isLoggedIn: false, user: null };
  }
}

export function setStoredAuth(user) {
  try {
    localStorage.setItem(
      STORAGE_KEY_AUTH,
      JSON.stringify({ isLoggedIn: true, user, lastLogin: new Date().toISOString() })
    );
  } catch (err) {
    console.error('Error saving auth session:', err);
  }
}

export function clearStoredAuth() {
  try {
    localStorage.removeItem(STORAGE_KEY_AUTH);
  } catch (err) {
    console.error('Error clearing auth session:', err);
  }
}

export function getRememberedCredentials() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_REMEMBER);
    if (!raw) return { email: '', password: '', rememberMe: true };
    const parsed = JSON.parse(raw);
    const email = parsed.email || '';
    if (parsed.password) {
      localStorage.setItem(
        STORAGE_KEY_REMEMBER,
        JSON.stringify({ email, rememberMe: parsed.rememberMe !== false })
      );
    }
    return { email, password: '', rememberMe: parsed.rememberMe !== false };
  } catch {
    return { email: '', password: '', rememberMe: true };
  }
}

export function saveRememberedCredentials({ email, rememberMe }) {
  try {
    if (rememberMe && email) {
      localStorage.setItem(
        STORAGE_KEY_REMEMBER,
        JSON.stringify({
          email: email.trim(),
          rememberMe: true,
          savedAt: new Date().toISOString()
        })
      );
    } else {
      localStorage.removeItem(STORAGE_KEY_REMEMBER);
    }
  } catch (err) {
    console.error('Error saving remembered email:', err);
  }
}
