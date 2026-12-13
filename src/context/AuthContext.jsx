import { useCallback, useEffect, useMemo, useState } from 'react';
import AuthContext from './authContext.js';
import api, { initializeCsrf } from '../lib/api.js';

function getUser(response) {
  return response.data.data.user;
}

async function loadCurrentUser() {
  await initializeCsrf();
  try {
    const response = await api.get('/auth/me');
    return getUser(response);
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading');
  const [sessionError, setSessionError] = useState('');

  const refreshUser = useCallback(async () => {
    const response = await api.get('/auth/me');
    const currentUser = getUser(response);
    setUser(currentUser);
    return currentUser;
  }, []);

  const restoreSession = useCallback(async () => {
    try {
      const currentUser = await loadCurrentUser();
      setUser(currentUser);
      setSessionError('');
      setStatus('ready');
    } catch (error) {
      setSessionError(
        error.response?.data?.error?.message ||
          'We could not connect to StreetPaws Connect. Check your connection and try again.',
      );
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadCurrentUser()
      .then((currentUser) => {
        if (!active) return;
        setUser(currentUser);
        setStatus('ready');
      })
      .catch((error) => {
        if (!active) return;
        setSessionError(
          error.response?.data?.error?.message ||
            'We could not connect to StreetPaws Connect. Check your connection and try again.',
        );
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    await initializeCsrf();
    const response = await api.post('/auth/login', credentials);
    const signedInUser = getUser(response);
    setUser(signedInUser);
    return signedInUser;
  }, []);

  const register = useCallback(async (details) => {
    await initializeCsrf();
    return api.post('/auth/register', details);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      sessionError,
      login,
      register,
      logout,
      refreshUser,
      restoreSession,
    }),
    [user, status, sessionError, login, register, logout, refreshUser, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
