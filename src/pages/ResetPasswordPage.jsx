import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import AuthCard, { FIELD } from '../components/auth/AuthCard';

export default function ResetPasswordPage() {
  const { completeReset } = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await completeReset(token, password);
      navigate('/', { replace: true }); // reset auto-logs you in
    } catch (err) {
      setError(err.message || 'This reset link is invalid or has expired.');
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthCard icon="error" title="Invalid link" subtitle="This password reset link is missing or malformed. Request a new one.">
        <Link to="/forgot-password" className="btn-primary w-full py-3 rounded-full text-[13px] font-semibold uppercase tracking-widest inline-flex items-center justify-center">
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard icon="lock_reset" title="Choose a new password" subtitle="Set a new password for your account.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <input
          className={FIELD}
          type="password"
          placeholder="New password (min 8 chars)"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        <input
          className={FIELD}
          type="password"
          placeholder="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={8}
        />
        {error && (
          <div className="text-[13px] text-error bg-[rgba(255,138,138,0.1)] border border-[rgba(255,138,138,0.25)] rounded-xl px-3 py-2">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn-primary w-full py-3.5 rounded-full text-[13px] font-semibold uppercase tracking-widest disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {busy && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
          Set password & sign in
        </button>
      </form>
    </AuthCard>
  );
}
