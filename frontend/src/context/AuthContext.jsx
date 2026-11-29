import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('ecoledger_user');
    const token = localStorage.getItem('ecoledger_token');

    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('ecoledger_user');
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const res = await authAPI.login({ username, password });
    if (res.data.success) {
      const { token, user: userData } = res.data;
      localStorage.setItem('ecoledger_token', token);
      localStorage.setItem('ecoledger_user', JSON.stringify(userData));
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
