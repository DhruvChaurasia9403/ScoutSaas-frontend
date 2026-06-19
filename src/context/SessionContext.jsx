import { createContext, useContext, useEffect, useState } from 'react';
import { api, refreshSession, setAccessToken } from '../lib/api';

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
  const [subscription, setSubscription] = useState(null); // { planCode, planName, maxRoster, features, ... }
  const [activeOrgId, setActiveOrgId] = useState(null); // selected org (multi-org users); null → first
  const [gmailNotice, setGmailNotice] = useState(null); // { ok, message } shown after the OAuth round-trip

  // Load the user profile + org credits + gmail status. Assumes an access token is set.
  async function loadSession() {
    const me = await api.me();
    setUser(me);
    setStatus('authenticated');
    // Apply a pending referral code once (best-effort; the backend is idempotent + capped).
    try {
      const ref = localStorage.getItem('veloraa_ref');
      if (ref) {
        await api.claimReferral(ref);
        localStorage.removeItem('veloraa_ref');
      }
    } catch {
      localStorage.removeItem('veloraa_ref');
    }
    const orgs = me?.organizations ?? [];
    let stored = null;
    try { stored = localStorage.getItem('veloraa_active_org'); } catch { /* ignore */ }
    const org = orgs.find((o) => o.organizationId === stored) ?? orgs[0];
    if (org) {
      setActiveOrgId(org.organizationId);
      try {
        const balance = await api.getCredits(org.organizationId);
        setCredits(balance.balance);
      } catch {
        setCredits(null);
      }
      try {
        setSubscription(await api.getSubscription(org.organizationId));
      } catch {
        setSubscription(null);
      }
    }
    try {
      setGmail(await api.gmailStatus());
    } catch {
      setGmail(null);
    }
  }

  async function bootstrap() {
    try {
      const restored = await refreshSession();
      if (!restored) {
        setUser(null);
        setStatus('anonymous');
        return;
      }
      await loadSession();
    } catch {
      setUser(null);
      setStatus('anonymous');
    }
  }

  // Adopt the access token from an auto-login response and load the session.
  async function establishSession(tokenResponse) {
    setAccessToken(tokenResponse.accessToken);
    await loadSession();
  }

  async function loginWithEmail(email, password, turnstileToken) {
    await establishSession(await api.loginWithEmail(email, password, turnstileToken));
  }
  async function completeVerify(token) {
    await establishSession(await api.verifyEmail(token));
  }
  async function completeReset(token, password) {
    await establishSession(await api.resetPassword(token, password));
  }
  // Password change revokes every session and returns a fresh one — adopt it so this tab stays signed in.
  async function changePassword(oldPassword, newPassword) {
    const resp = await api.changePassword(oldPassword, newPassword);
    setAccessToken(resp.accessToken);
  }
  async function updateName(name) {
    const me = await api.updateProfile(name);
    setUser(me);
    return me;
  }

  useEffect(() => {
    // Capture a referral code from the share link (?ref=CODE) for later claiming.
    try {
      const ref = new URLSearchParams(window.location.search).get('ref');
      if (ref) localStorage.setItem('veloraa_ref', ref.trim());
    } catch {
      /* ignore */
    }
    bootstrap();
  }, []);

  // Handle the return from the Gmail OAuth round-trip. The API redirects back to the SPA with
  // ?gmail=connected or ?gmail=error&reason=... — surface a toast, refresh status, and strip the
  // params so a reload doesn't replay the notice.
  useEffect(() => {
    let params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return undefined;
    }
    const result = params.get('gmail');
    if (result !== 'connected' && result !== 'error') return undefined;

    if (result === 'connected') {
      refreshGmail();
      setGmailNotice({ ok: true, message: 'Gmail connected — you can now send outreach from your own inbox.' });
    } else {
      const reason = (params.get('reason') || '').trim();
      setGmailNotice({ ok: false, message: reason || 'Gmail connection failed. Please try connecting again.' });
    }
    try {
      params.delete('gmail');
      params.delete('reason');
      const qs = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash);
    } catch {
      /* ignore */
    }
    const timer = setTimeout(() => setGmailNotice(null), 8000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const organizations = user?.organizations ?? [];
  // Active org = the selected one (persisted) if the user still belongs to it, else the first.
  const activeOrg = organizations.find((o) => o.organizationId === activeOrgId) ?? organizations[0] ?? null;

  function setActiveOrg(orgId) {
    if (!orgId) return;
    setActiveOrgId(orgId);
    try { localStorage.setItem('veloraa_active_org', orgId); } catch { /* ignore */ }
    // Re-pull the new org's credits + plan (use orgId directly; derived activeOrg updates next render).
    api.getCredits(orgId).then((b) => setCredits(b.balance)).catch(() => {});
    api.getSubscription(orgId).then(setSubscription).catch(() => {});
  }

  // Keep credits + plan fresh without a hard reload: re-pull whenever the tab regains focus
  // (e.g. after an admin grants credits / changes the plan, or credits are spent in another view).
  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    const onFocus = () => {
      if (document.hidden) return;
      refreshCredits();
      refreshSubscription();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, activeOrg?.organizationId]);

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

  async function refreshSubscription() {
    if (!activeOrg) return;
    try {
      setSubscription(await api.getSubscription(activeOrg.organizationId));
    } catch {
      /* keep previous */
    }
  }

  // True if the active org's plan unlocks a feature (e.g. 'BULK', 'API', 'GMAIL_SEND').
  function hasFeature(feature) {
    return Boolean(subscription?.features?.includes(feature));
  }

  async function connectGmail() {
    const { url } = await api.gmailConnect();
    window.location.href = url; // full-page redirect into Google consent
  }

  async function logout() {
    await api.logout();
    try { localStorage.removeItem('veloraa_active_org'); } catch { /* ignore */ }
    setActiveOrgId(null);
    setUser(null);
    setCredits(null);
    setGmail(null);
    setSubscription(null);
    setStatus('anonymous');
  }

  async function deleteAccount(password) {
    await api.deleteAccount(password);
    setAccessToken(null);
    setUser(null);
    setCredits(null);
    setGmail(null);
    setSubscription(null);
    setStatus('anonymous');
  }

  const value = {
    status,
    user,
    activeOrg,
    organizations,
    setActiveOrg,
    credits,
    gmail,
    subscription,
    hasFeature,
    refreshSubscription,
    refreshCredits,
    refreshGmail,
    connectGmail,
    login: api.login, // Google OAuth (full-page redirect)
    loginWithEmail,
    registerWithEmail: api.registerWithEmail,
    requestPasswordReset: api.requestPasswordReset,
    resendVerification: api.resendVerification,
    completeVerify,
    completeReset,
    changePassword,
    updateName,
    deleteAccount,
    logout,
    refresh: bootstrap,
    gmailNotice,
    dismissGmailNotice: () => setGmailNotice(null),
  };
  return (
    <SessionContext.Provider value={value}>
      {children}
      {gmailNotice && (
        <div
          role="status"
          onClick={() => setGmailNotice(null)}
          style={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            maxWidth: 460,
            padding: '12px 18px',
            borderRadius: 12,
            cursor: 'pointer',
            color: '#fff',
            fontSize: 14,
            lineHeight: 1.4,
            boxShadow: '0 10px 30px rgba(0,0,0,.35)',
            background: gmailNotice.ok
              ? 'linear-gradient(90deg,#16a34a,#22c55e)'
              : 'linear-gradient(90deg,#b91c1c,#ef4444)',
          }}
        >
          {gmailNotice.message}
        </div>
      )}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return ctx;
}
