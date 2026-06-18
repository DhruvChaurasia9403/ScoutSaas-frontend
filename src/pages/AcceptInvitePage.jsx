import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';
import BrandMark from '../components/ui/BrandMark';

const PENDING_KEY = 'veloraa_pending_invite';

/**
 * Lands the team-invite email link. If signed in, accepts immediately, refreshes the session,
 * switches into the joined org, and enters the app. If signed out, stashes the token and sends
 * the user to sign in / create an account — the app picks the pending invite back up after auth.
 */
export default function AcceptInvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { status, refresh, setActiveOrg } = useSession();
  const navigate = useNavigate();
  const [view, setView] = useState({ phase: 'working' }); // working | done | error | signin
  const ran = useRef(false);

  useEffect(() => {
    if (!token) { setView({ phase: 'error', message: 'This invitation link is missing its token.' }); return; }
    if (status === 'loading') return;
    if (status === 'anonymous') {
      try { sessionStorage.setItem(PENDING_KEY, token); } catch { /* ignore */ }
      setView({ phase: 'signin' });
      return;
    }
    if (ran.current) return; // accept exactly once
    ran.current = true;
    (async () => {
      try {
        const res = await api.acceptInvite(token);
        try { sessionStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
        await refresh?.();           // pull the new membership into the session
        setActiveOrg?.(res.organizationId); // switch into the org they just joined
        setView({ phase: 'done', org: res.organizationName });
      } catch (e) {
        setView({ phase: 'error', message: e.message });
      }
    })();
  }, [token, status, refresh, setActiveOrg]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md bg-surface border border-outline-variant rounded-2xl p-8 text-center shadow-[0_24px_60px_-30px_rgba(20,20,20,0.3)]">
        <div className="flex justify-center mb-5"><BrandMark size={40} className="rounded-xl" /></div>

        {view.phase === 'working' && (
          <>
            <span className="material-symbols-outlined text-[34px] text-primary animate-spin">progress_activity</span>
            <p className="text-on-surface-variant mt-3">Joining the workspace…</p>
          </>
        )}

        {view.phase === 'done' && (
          <>
            <span className="material-symbols-outlined text-[40px] text-success">check_circle</span>
            <h1 className="text-[20px] font-bold text-on-surface mt-3">You've joined {view.org || 'the team'}</h1>
            <p className="text-on-surface-variant text-sm mt-2">You now have access to this workspace.</p>
            <button onClick={() => navigate('/')}
              className="mt-6 w-full py-3 rounded-full text-[13px] font-semibold uppercase tracking-widest bg-primary text-white hover:bg-primary/90 transition">
              Go to the workspace
            </button>
          </>
        )}

        {view.phase === 'signin' && (
          <>
            <span className="material-symbols-outlined text-[40px] text-primary">group_add</span>
            <h1 className="text-[20px] font-bold text-on-surface mt-3">You've been invited to a workspace</h1>
            <p className="text-on-surface-variant text-sm mt-2">
              Sign in — or create your account with the invited email — and you'll join automatically.
            </p>
            <button onClick={() => navigate('/')}
              className="mt-6 w-full py-3 rounded-full text-[13px] font-semibold uppercase tracking-widest bg-primary text-white hover:bg-primary/90 transition">
              Sign in to accept
            </button>
          </>
        )}

        {view.phase === 'error' && (
          <>
            <span className="material-symbols-outlined text-[40px] text-error">error</span>
            <h1 className="text-[20px] font-bold text-on-surface mt-3">Couldn't accept the invite</h1>
            <p className="text-on-surface-variant text-sm mt-2">{view.message}</p>
            <button onClick={() => navigate('/')}
              className="mt-6 w-full py-3 rounded-full text-[13px] font-semibold uppercase tracking-widest border border-outline-variant text-on-surface hover:bg-surface-container-high transition">
              Continue to ScoutSaaS
            </button>
          </>
        )}
      </div>
    </div>
  );
}
