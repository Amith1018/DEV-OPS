import React, { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export const ROLE_HOME_PATHS = {
  super_admin: '/superadmin/dashboard',
  hospital_admin: '/hospital/dashboard',
  doctor: '/doctor/dashboard',
  patient: '/',
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('mc_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('mc_access_token')));

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('mc_access_token');
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return null;
    }
    try {
      const res = await authService.me();
      setUser(res.user);
      setProfile(res.profile);
      localStorage.setItem('mc_user', JSON.stringify(res.user));
      return res.user;
    } catch {
      localStorage.removeItem('mc_access_token');
      localStorage.removeItem('mc_refresh_token');
      localStorage.removeItem('mc_user');
      setUser(null);
      setProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const setSession = useCallback((data) => {
    if (data.access_token) localStorage.setItem('mc_access_token', data.access_token);
    if (data.refresh_token) localStorage.setItem('mc_refresh_token', data.refresh_token);
    if (data.user) {
      localStorage.setItem('mc_user', JSON.stringify(data.user));
      setUser(data.user);
    }
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      setSession(data);
      await refreshProfile();
      return data;
    },
    [refreshProfile, setSession]
  );

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem('mc_access_token')) {
        await authService.logout();
      }
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      localStorage.removeItem('mc_access_token');
      localStorage.removeItem('mc_refresh_token');
      localStorage.removeItem('mc_user');
      setUser(null);
      setProfile(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
        setSession,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
