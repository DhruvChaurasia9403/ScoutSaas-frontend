import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';

/**
 * Landing route after Google redirects back. The SessionProvider has already picked
 * up the freshly set refresh cookie, so we wait for the session to resolve and then
 * route by role: platform admins land directly in the Admin console, everyone else
 * in the Lead Engine. (The session resolves the user before flipping to
 * 'authenticated', so user.role is available here.)
 */
export default function AuthCallback() {
  const { status, user } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(user?.role === 'ADMIN' ? '/admin' : '/', { replace: true });
    } else if (status === 'anonymous') {
      navigate('/', { replace: true });
    }
  }, [status, user, navigate]);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-background text-on-surface aurora-bg">
      <div className="flex flex-col items-center gap-4 text-outline">
        <span className="material-symbols-outlined text-[40px] animate-spin-slow text-primary">progress_activity</span>
        <p className="text-sm tracking-wide">Signing you in…</p>
      </div>
    </div>
  );
}
