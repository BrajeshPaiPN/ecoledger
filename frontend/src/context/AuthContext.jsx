import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    if (window.location.pathname === '/login') {
      window.history.replaceState({}, '', '/');
    }

    const token = localStorage.getItem('ecoledger_token');
    if (!token) {
      localStorage.removeItem('ecoledger_user');
      setLoading(false);
      return undefined;
    }

    authAPI
      .getCurrentUser()
      .then((res) => {
        if (!active) return;
        if (res.data?.success && res.data.user) {
          localStorage.setItem('ecoledger_user', JSON.stringify(res.data.user));
          setUser(res.data.user);
        } else {
          localStorage.removeItem('ecoledger_token');
          localStorage.removeItem('ecoledger_user');
          setUser(null);
        }
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem('ecoledger_token');
        localStorage.removeItem('ecoledger_user');
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null);
    };
    window.addEventListener('ecoledger:auth-expired', handleAuthExpired);
    return () => window.removeEventListener('ecoledger:auth-expired', handleAuthExpired);
  }, []);

  const login = async (username, password) => {
    const res = await authAPI.login({ username, password });
    if (res.data.success) {
      const { token, user: userData } = res.data;
      localStorage.setItem('ecoledger_token', token);
      localStorage.setItem('ecoledger_user', JSON.stringify(userData));
      if (window.location.pathname !== '/') {
        window.history.replaceState({}, '', '/');
      }
      setUser(userData);
      return userData;
    }
    throw new Error(res.data.error || 'Login failed');
  };

  const logout = () => {
    localStorage.removeItem('ecoledger_token');
    localStorage.removeItem('ecoledger_user');
    setUser(null);
  };

  const hasRole = (...roles) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, hasRole, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
