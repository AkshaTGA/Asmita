import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from './services/auth.service';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const res = await authService.getCurrentUser();
      const userData = res?.data?.data || res?.data || res?.user;
      if (userData && (userData.id || userData.email)) {
        setUser(userData);
      } else {
        setUser(null);
        try { localStorage.removeItem('asmita_token'); } catch (e) {}
      }
    } catch (err) {
      const status = err?.status || err?.response?.status;
      // CRITICAL: Only clear the session if the server explicitly reports 401 Unauthorized
      // (expired session or invalid token). Do NOT log out the administrator on temporary 429,
      // 500, 502, 503, or temporary network disconnects!
      if (status === 401) {
        setUser(null);
        try { localStorage.removeItem('asmita_token'); } catch (e) {}
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    const userData = res?.data?.user || res?.data?.data?.user;
    const token = res?.data?.token || res?.data?.data?.token;

    if (token) {
      try {
        localStorage.setItem('asmita_token', token);
      } catch (e) {}
    }

    if (userData) {
      setUser(userData);
    } else {
      // Re-fetch current user profile to ensure state consistency
      await fetchCurrentUser();
    }
    return res;
  };

  const logout = async () => {
    try {
      try { localStorage.removeItem('asmita_token'); } catch (e) {}
      await authService.logout();
    } catch (e) {
      // Silently proceed with local session cleanup
    } finally {
      try { localStorage.removeItem('asmita_token'); } catch (e) {}
      setUser(null);
    }
  };

  // Only one application role: ADMIN
  const isAdmin = user
    ? (user.role === 'admin' || user.role_name === 'admin' || user.role === 'super_admin' || user.role_name === 'super_admin')
    : false;

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin,
        isStaff: isAdmin,
        isSuperAdmin: isAdmin,
        loading,
        login,
        logout,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
