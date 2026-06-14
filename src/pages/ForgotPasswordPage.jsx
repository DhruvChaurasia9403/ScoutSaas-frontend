import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import AuthCard, { FIELD } from '../components/auth/AuthCard';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useSession();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await requestPasswordReset(email.trim());
    } catch {
      /* generic by design — never reveal whether the email exists */
    } finally {
      setBusy(false);
      setSent(true);
    }
  }

  if (sent) {
    return (
      <AuthCard
        icon="mark_email_read"
        title="Check your inbox"
        subtitle="If an account exists for that email, we've sent a link to reset your password. The link expires in 1 hour."
      >
        <Link to="/" className="btn-primary w-full py-3 rounded-full text-[13px] font-semibold uppercase tracking-widest inline-flex items-center justify-center">
          Back to sign in
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard icon="lock_reset" title="Reset your password" subtitle="Enter your email and we'll send you a reset link.">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <input
          className={FIELD}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="btn-primary w-full py-3.5 rounded-full text-[13px] font-semibold uppercase tracking-widest disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {busy && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
          Send reset link
        </button>
        <Link to="/" className="text-center text-[13px] text-on-surface-variant hover:text-primary transition-colors">
          Back to sign in
        </Link>
      </form>
    </AuthCard>
  );
}
