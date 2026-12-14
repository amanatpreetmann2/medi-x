/**
 * Medix Healthcare Portal - Backend API Client
 * Communicates with the Express + MongoDB Atlas REST API using Fetch.
 */

const TOKEN_KEY = 'medix_auth_token';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (err) {
    console.error('Failed to store auth token:', err);
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (err) {
    console.error('Failed to clear auth token:', err);
  }
}

export async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${API_BASE}${endpoint}`;

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers
    });
  } catch {
    throw new Error('Unable to reach Medix server. Please ensure the backend server is running.');
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => ({}))
    : {};

  if (!response.ok) {
    let fallbackMsg = `Request failed (${response.status})`;
    if (response.status === 403 && !data.message && !data.error) {
      fallbackMsg =
        'Backend returned 403 Forbidden (often caused on macOS if AirPlay Receiver is on port 5000 or the Express server is not running). Start the backend with: npm run server (port 5050).';
    } else if (response.status === 502 || response.status === 504) {
      fallbackMsg =
        'Cannot reach the Medix backend server on port 5050. Start it with: npm run server';
    }
    const err = new Error(data.message || data.error || fallbackMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}
