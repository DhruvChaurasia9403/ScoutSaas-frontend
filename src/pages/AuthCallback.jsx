import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../context/SessionContext';

/**
 * Landing route after Google redirects back. The SessionProvider has already
 * picked up the freshly set refresh cookie, so we just wait for the session to
 * resolve and bounce to the app (or login if it failed).
 */
export default function AuthCallback() {
  const { status } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (status !== 'loading') {
      navigate('/', { replace: true });
    }
  }, [status, navigate]);

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-background text-on-surface">
      <div className="flex flex-col items-center gap-4 text-outline">
        <span className="material-symbols-outlined text-[40px] animate-spin text-primary">progress_activity</span>
        <p className="text-sm">Signing you in…</p>
      </div>
    </div>
  );
}
