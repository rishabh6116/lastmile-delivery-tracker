import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('lm_token'));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('lm_user');
    return raw ? JSON.parse(raw) : null;
  });

  const persist = (t, u) => {
    setToken(t);
    setUser(u);
    localStorage.setItem('lm_token', t);
    localStorage.setItem('lm_user', JSON.stringify(u));
  };

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    persist(data.token, data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.post('/auth/register', payload);
    persist(data.token, data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('lm_token');
    localStorage.removeItem('lm_user');
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
