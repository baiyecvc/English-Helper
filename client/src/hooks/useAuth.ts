import { useState, useCallback } from 'react';

export function useAuth() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem('token')
  );
  const [email, setEmail] = useState<string | null>(() =>
    localStorage.getItem('email')
  );

  const save = useCallback((t: string, e: string) => {
    localStorage.setItem('token', t);
    localStorage.setItem('email', e);
    setToken(t);
    setEmail(e);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    setToken(null);
    setEmail(null);
  }, []);

  return { token, email, save, logout };
}
