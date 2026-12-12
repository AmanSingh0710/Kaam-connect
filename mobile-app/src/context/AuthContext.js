
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';

import * as SecureStore from 'expo-secure-store';

import api, { TOKEN_KEY } from '../services/api';
import {connectSocket,disconnectSocket,} from '../services/socket';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false);

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  // Restore an existing session.
  const restoreSession = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!mountedRef.current) return;

    setLoading(true);
    setAuthError(null);
    setSessionCheckFailed(false);

    try {
      const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      if (!storedToken) {
        setUser(null);
        setToken(null);
        disconnectSocket();
        return;
      }

      const response = await api.get('/auth/me', {
        timeout: 20000,
      });

      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      const currentUser = response.data?.user;

      if (!currentUser || !currentUser.role) {
        throw new Error('Invalid authentication response from server.');
      }

      setToken(storedToken);
      setUser(currentUser);
      setAuthError(null);
      setSessionCheckFailed(false);

      try {
        connectSocket(storedToken);
      } catch (socketError) {
        console.warn('Socket initialization failed:', socketError.message);
      }
    } catch (error) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;

      if (error.response?.status === 401) {
        // Only an unauthorized token is automatically removed.
        try {
          await SecureStore.deleteItemAsync(TOKEN_KEY);
        } catch (storageError) {
          console.warn('Unable to remove expired token:', storageError.message);
        }

        if (!mountedRef.current || requestId !== requestIdRef.current) return;

        setUser(null);
        setToken(null);
        disconnectSocket();
        setAuthError(null);
        setSessionCheckFailed(false);
      } else {
        // Preserve the token if the server is unavailable.
        setAuthError(
          error.response?.status === 403
            ? 'Your account cannot currently access this service.'
            : 'Unable to verify your session. Please check your internet connection.'
        );

        setSessionCheckFailed(true);

        console.warn('Session restoration failed:', error.message);
      }
    } finally {
      if (mountedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    restoreSession();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
      disconnectSocket();
    };
  }, [restoreSession]);

  // Save login session.
  const signInWithSession = useCallback(async (newToken, newUser) => {
    requestIdRef.current += 1;
    if (
      typeof newToken !== 'string' ||
      !newToken.trim() ||
      !newUser ||
      typeof newUser !== 'object' ||
      !newUser.role
    ) {
      throw new Error('Valid authentication token and user are required.');
    }

    // Persist before updating authenticated application state.
    await SecureStore.setItemAsync(TOKEN_KEY, newToken);

    setToken(newToken);
    setUser(newUser);
    setAuthError(null);
    setSessionCheckFailed(false);

    try {
      connectSocket(newToken);
    } catch (error) {
      console.warn('Socket initialization failed:', error.message);
    }
  }, []);

  // Update user information.
  const updateUser = useCallback((updatedUser) => {
    if (!updatedUser || typeof updatedUser !== 'object') {
      return;
    }

    setUser((previousUser) => (
      previousUser
        ? { ...previousUser, ...updatedUser }
        : updatedUser
    ));
  }, []);

  // Logout.
  const logout = useCallback(async () => {
    requestIdRef.current += 1;
    disconnectSocket();

    // Clear UI authentication immediately.
    setUser(null);
    setToken(null);
    setAuthError(null);
    setSessionCheckFailed(false);

    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch (error) {
      console.error('Logout storage cleanup failed:', error);
      throw new Error('Unable to clear the saved authentication token.');
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      authError,
      sessionCheckFailed,
      signInWithSession,
      updateUser,
      setUser: updateUser,
      logout,
      restoreSession,
    }),
    [
      user,
      token,
      loading,
      authError,
      sessionCheckFailed,
      signInWithSession,
      updateUser,
      logout,
      restoreSession,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }

  return context;
}
