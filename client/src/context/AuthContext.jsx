import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('office_mgmt_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(localStorage.getItem('office_mgmt_token') || null);
  const [loading, setLoading] = useState(() => !localStorage.getItem('office_mgmt_token'));

  useEffect(() => {
    let isMounted = true;
    const safetyTimeout = setTimeout(() => {
      if (isMounted) {
        console.warn('Auth verification timeout safety triggered.');
        setLoading(false);
      }
    }, 6000);

    const verifyUser = async () => {
      const storedToken = localStorage.getItem('office_mgmt_token');
      if (!storedToken) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await api.get('/auth/me');
        if (res.data?.success && isMounted) {
          setUser(res.data.user);
          localStorage.setItem('office_mgmt_user', JSON.stringify(res.data.user));
        }
      } catch (err) {
        console.error('Session verification failed:', err);
        localStorage.removeItem('office_mgmt_token');
        localStorage.removeItem('office_mgmt_user');
        if (isMounted) {
          setUser(null);
          setToken(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
        clearTimeout(safetyTimeout);
      }
    };

    verifyUser();

    return () => {
      isMounted = false;
      clearTimeout(safetyTimeout);
    };
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      localStorage.setItem('office_mgmt_token', res.data.token);
      localStorage.setItem('office_mgmt_user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
    }
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('office_mgmt_token');
    localStorage.removeItem('office_mgmt_user');
    setToken(null);
    setUser(null);
  };

  const isAdmin = user?.role === 'Admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAdmin,
        login,
        logout,
        setUser,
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
