import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';

const AuthContext = createContext(null);
const TOKEN_KEY = 'kaamconnect_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!mounted) return;

        if (!storedToken) {
          setLoading(false);
          return;
        }

        setToken(storedToken);

        try {
          const response = await api.get('/auth/me');
          if (!mounted) return;

          const currentUser = response.data?.user;
          if (!currentUser) {
            throw new Error('Invalid user session');
          }

          setUser(currentUser);
          setAuthError(null);
          connectSocket(storedToken);
        } catch (error) {
          if (!mounted) return;

          const status = error.response?.status;
          if (status === 401 || status === 403) {
            await SecureStore.deleteItemAsync(TOKEN_KEY);
            if (!mounted) return;

            setToken(null);
            setUser(null);
            disconnectSocket();
          } else {
            setAuthError('Unable to verify your session. Please check your internet connection.');
          }
        }
      } catch {
        if (mounted) {
          setAuthError('Unable to restore your saved session.');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const signInWithSession = useCallback(async (newToken, newUser) => {
    if (!newToken || !newUser) {
      throw new Error('Valid token and user are required.');
    }

    await SecureStore.setItemAsync(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setAuthError(null);
    connectSocket(newToken);
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const logout = useCallback(async () => {
    disconnectSocket();
    setToken(null);
    setUser(null);
    setAuthError(null);

    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    } catch {
      throw new Error('Unable to clear saved login session.');
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      authError,
      signInWithSession,
      logout,
      setUser: updateUser,
    }),
    [user, token, loading, authError, signInWithSession, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}