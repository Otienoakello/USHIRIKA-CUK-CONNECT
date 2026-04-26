import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import apiClient, { setAccessToken, clearAccessToken, getAccessToken } from '../api/client';
import { API_ENDPOINTS } from '../shared/contracts';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Listen for session-expired events from the Axios interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      clearAccessToken();
      setUser(null);
    };
    window.addEventListener('auth:session-expired', handleSessionExpired);
    return () => window.removeEventListener('auth:session-expired', handleSessionExpired);
  }, []);

  // Single auth initializer — runs once on mount
  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = getAccessToken();

        if (token) {
          // We have a token — validate it by fetching profile
          const res = await apiClient.get(API_ENDPOINTS.GET_ME);
          if (res.status === 'success' && res.data?.user) {
            setUser(res.data.user);
          } else {
            clearAccessToken();
          }
        } else {
          // Try silent refresh via httpOnly cookie
          try {
            const res = await axios.post(
              API_ENDPOINTS.REFRESH_TOKEN, {},
              { withCredentials: true }
            );
            const newToken = res.data?.data?.accessToken;
            if (newToken) {
              setAccessToken(newToken);
              const meRes = await apiClient.get(API_ENDPOINTS.GET_ME);
              if (meRes.status === 'success' && meRes.data?.user) {
                setUser(meRes.data.user);
              }
            }
          } catch {
            // No valid session — stay as guest
          }
        }
      } catch {
        clearAccessToken();
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials) => {
    const response = await apiClient.post(API_ENDPOINTS.LOGIN, credentials);
    if (response.status === 'success' && response.data) {
      if (response.data.accessToken) {
        setAccessToken(response.data.accessToken);
      }
      if (response.data.user) {
        setUser(response.data.user);
      }
    }
    return response;
  };

  const register = async (data) => {
    return await apiClient.post(API_ENDPOINTS.REGISTER, data);
  };

  const logout = useCallback(async () => {
    try {
      await apiClient.post(API_ENDPOINTS.LOGOUT);
    } catch { /* ignore */ }
    clearAccessToken();
    setUser(null);
  }, []);

  const isLecturer = user?.role === 'lecturer' || user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser, isLecturer }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
