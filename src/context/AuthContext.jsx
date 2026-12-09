import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  getStoredAuth,
  setStoredAuth,
  clearStoredAuth,
  saveRememberedCredentials
} from '../utils/authStorage';
import {
  apiRequest,
  getAuthToken,
  setAuthToken,
  clearAuthToken
} from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const initialToken = getAuthToken();
  const initialAuth = getStoredAuth();

  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(initialToken && initialAuth.isLoggedIn));
  const [user, setUser] = useState(initialToken ? initialAuth.user : null);
  const [loading, setLoading] = useState(Boolean(initialToken));

  const applyAuthenticatedSession = useCallback((token, userData) => {
    if (token) setAuthToken(token);
    setUser(userData);
    setIsLoggedIn(true);
    setStoredAuth(userData);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      setIsLoggedIn(false);
      setUser(null);
      return null;
    }

    try {
      const data = await apiRequest('/api/auth/me');
      if (data?.user) {
        setUser(data.user);
        setIsLoggedIn(true);
        setStoredAuth(data.user);
        return data.user;
      }
      return null;
    } catch (err) {
      if (err.status === 401) {
        clearAuthToken();
        clearStoredAuth();
        setIsLoggedIn(false);
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialToken) {
      refreshProfile();
    } else {
      setLoading(false);
    }
  }, [initialToken, refreshProfile]);

  const loginWithEmail = async ({ email, password, rememberMe }) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    saveRememberedCredentials({ email, rememberMe });
    applyAuthenticatedSession(data.token, data.user);
    return data.user;
  };

  const registerWithEmail = async ({ name, email, password, rememberMe }) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });
    saveRememberedCredentials({ email, rememberMe });
    applyAuthenticatedSession(data.token, data.user);
    return data.user;
  };

  const loginWithGoogle = async ({ email, name, avatar }) => {
    const data = await apiRequest('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ email, name, avatar })
    });
    saveRememberedCredentials({ email, rememberMe: true });
    applyAuthenticatedSession(data.token, data.user);
    return data.user;
  };

  const login = (userData) => {
    if (userData) {
      setUser(userData);
      setIsLoggedIn(true);
      setStoredAuth(userData);
    }
  };

  const logout = async () => {
    const token = getAuthToken();
    if (token) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      } catch {
        // Proceed with client-side session clear even if server is unreachable
      }
    }
    clearAuthToken();
    clearStoredAuth();
    setIsLoggedIn(false);
    setUser(null);
  };

  const switchPatient = async (patient) => {
    if (!patient?.email) return null;
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: patient.email,
        password: patient.password || 'MedixPatient2026!'
      })
    });
    applyAuthenticatedSession(data.token, data.user);
    return data.user;
  };

  const updateUser = async (updatedFields) => {
    const data = await apiRequest('/api/patients/me', {
      method: 'PUT',
      body: JSON.stringify(updatedFields)
    });
    const updatedUser = data.patient || { ...(user || {}), ...updatedFields };
    setUser(updatedUser);
    setStoredAuth(updatedUser);
    return updatedUser;
  };

  const value = {
    user,
    isLoggedIn,
    loading,
    login,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    logout,
    switchPatient,
    updateUser,
    refreshProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
