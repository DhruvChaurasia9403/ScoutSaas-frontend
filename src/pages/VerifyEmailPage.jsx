import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import AuthCard from '../components/auth/AuthCard';

export default function VerifyEmailPage() {
  const { completeVerify } = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');
  const [error, setError] = useState(null);
  const ran = useRef(false); // verification token is single-use; guard against StrictMode double-run

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setError('This verification link is missing its token.');
      return;
    }
    completeVerify(token)
      .then(() => navigate('/', { replace: true })) // verification auto-logs you in
      .catch((err) => setError(err.message || 'This verification link is invalid or has expired.'));
  }, [token, completeVerify, navigate]);

  if (error) {
    return (
      <AuthCard icon="error" title="Verification failed" subtitle={error}>
        <Link to="/" className="btn-primary w-full py-3 rounded-full text-[13px] font-semibold uppercase tracking-widest inline-flex items-center justify-center">
          Back to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard icon="hourglass_top" title="Verifying your email…" subtitle="Hang tight — this only takes a moment.">
      <div className="flex justify-center py-2">
        <span className="material-symbols-outlined text-[28px] animate-spin text-primary">progress_activity</span>
      </div>
    </AuthCard>
  );
}
