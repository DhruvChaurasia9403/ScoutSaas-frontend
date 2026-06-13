import { createContext, useContext, useEffect, useState } from 'react';
import { api, refreshSession } from '../lib/api';

const SessionContext = createContext(null);

/**
 * Holds the authenticated session, the active org's credit balance, and the
 * user's Gmail connection status. On mount it restores the session from the
 * refresh cookie.
 */
export function SessionProvider({ children }) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'authenticated' | 'anonymous'
  const [user, setUser] = useState(null);
  const [credits, setCredits] = useState(null);
  const [gmail, setGmail] = useState(null); // { connected, email }

  async function bootstrap() {
    try {
      const restored = await refreshSession();
      if (!restored) {
        setUser(null);
        setStatus('anonymous');
        return;
      }
      const me = await api.me();
      setUser(me);
      setStatus('authenticated');
      const org = me?.organizations?.[0];
      if (org) {
        try {
          const balance = await api.getCredits(org.organizationId);
          setCredits(balance.balance);
        } catch {
          setCredits(null);
        }
      }
      try {
        setGmail(await api.gmailStatus());
      } catch {
        setGmail(null);
      }
    } catch {
      setUser(null);
      setStatus('anonymous');
    }
  }

  useEffect(() => {
    bootstrap();
  }, []);

  const activeOrg = user?.organizations?.[0] ?? null;

  async function refreshCredits() {
    if (!activeOrg) return;
    try {
      const balance = await api.getCredits(activeOrg.organizationId);
      setCredits(balance.balance);
    } catch {
      /* keep previous */
    }
  }

  async function refreshGmail() {
    try {
      setGmail(await api.gmailStatus());
    } catch {
      /* keep previous */
    }
  }

  async function connectGmail() {
    const { url } = await api.gmailConnect();
    window.location.href = url; // full-page redirect into Google consent
  }

  async function logout() {
    await api.logout();
    setUser(null);
    setCredits(null);
    setGmail(null);
    setStatus('anonymous');
  }

  const value = {
    status,
    user,
    activeOrg,
    credits,
    gmail,
    refreshCredits,
    refreshGmail,
    connectGmail,
    login: api.login,
    logout,
    refresh: bootstrap,
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return ctx;
}
