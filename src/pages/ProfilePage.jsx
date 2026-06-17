import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';

const FIELD =
  'bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 text-[14px] text-on-surface ' +
  'placeholder:text-outline outline-none focus:border-[rgba(166,168,255,0.55)] focus:ring-0 transition-colors';

function Stat({ label, value, accent }) {
  return (
    <div className="glass-panel rounded-xl p-5">
      <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">{label}</div>
      <div className={`text-[22px] font-bold leading-none ${accent || 'text-on-surface'}`}>{value}</div>
    </div>
  );
}

function Feedback({ msg }) {
  if (!msg) return null;
  const ok = msg.ok;
  return (
    <p className={`mt-3 text-[13px] ${ok ? 'text-success' : 'text-error'}`}>{msg.text}</p>
  );
}

// Edit the display name that also signs outreach emails.
function NameSection({ currentName }) {
  const { updateName } = useSession();
  const [name, setName] = useState(currentName || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      await updateName(name.trim());
      setMsg({ ok: true, text: 'Saved.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Could not save your name.' });
    } finally {
      setBusy(false);
    }
  }

  const unchanged = name.trim() === (currentName || '').trim();

  return (
    <section className="glass-panel rounded-2xl p-7">
      <h2 className="text-[15px] font-bold text-on-surface mb-1">Display name</h2>
      <p className="text-sm text-outline mb-4">Used across the app and as the sign-off on outreach you send.</p>
      <form onSubmit={save} className="flex gap-3 items-center flex-wrap">
        <input
          className={`${FIELD} flex-1 min-w-[200px]`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          maxLength={200}
          required
        />
        <button
          type="submit"
          disabled={busy || unchanged || !name.trim()}
          className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Save
        </button>
      </form>
      <Feedback msg={msg} />
    </section>
  );
}

// Change or set the account password.
function PasswordSection() {
  const { changePassword } = useSession();
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    if (newPw.length < 8) {
      setMsg({ ok: false, text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPw !== confirm) {
      setMsg({ ok: false, text: 'New passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      await changePassword(oldPw || null, newPw);
      setMsg({ ok: true, text: 'Password updated. Other sessions have been signed out.' });
      setOldPw('');
      setNewPw('');
      setConfirm('');
    } catch (err) {
      setMsg({ ok: false, text: err.message || 'Could not update your password.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass-panel rounded-2xl p-7">
      <h2 className="text-[15px] font-bold text-on-surface mb-1">Password</h2>
      <p className="text-sm text-outline mb-4">
        Set or change your password. Leave the current password blank if you signed up with Google and
        haven't set one yet.
      </p>
      <form onSubmit={submit} className="flex flex-col gap-3 max-w-sm">
        <input
          className={FIELD}
          type="password"
          placeholder="Current password (if set)"
          autoComplete="current-password"
          value={oldPw}
          onChange={(e) => setOldPw(e.target.value)}
        />
        <input
          className={FIELD}
          type="password"
          placeholder="New password (min 8 chars)"
          autoComplete="new-password"
          value={newPw}
          onChange={(e) => setNewPw(e.target.value)}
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
        <button
          type="submit"
          disabled={busy}
          className="btn-primary self-start px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Update password
        </button>
      </form>
      <Feedback msg={msg} />
    </section>
  );
}

function DeleteAccountModal({ onClose }) {
  const { deleteAccount } = useSession();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit() {
    if (confirm !== 'DELETE') {
      setError('Type DELETE to confirm.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await deleteAccount(password || null); // on success the session clears and the app returns to login
    } catch (e) {
      setError(e.message || 'Could not delete your account.');
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div
        className="w-full max-w-md glass-panel-elevated bg-surface-container-low border border-[rgba(255,138,138,0.2)] rounded-2xl p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-2 text-error">
          <span className="material-symbols-outlined text-[22px]">warning</span>
          <h3 className="text-[17px] font-bold">Delete your account</h3>
        </div>
        <p className="text-sm text-on-surface-variant mb-5 leading-relaxed">
          This anonymizes your personal data, disconnects access, and signs you out everywhere. This cannot be
          undone. Consider downloading your data first.
        </p>
        <div className="flex flex-col gap-3">
          <input
            className={FIELD}
            type="password"
            placeholder="Current password (if you set one)"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <input
            className={FIELD}
            type="text"
            placeholder='Type DELETE to confirm'
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {error && <p className="text-[13px] text-error">{error}</p>}
          <div className="flex gap-2 justify-end mt-1">
            <button onClick={onClose} className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-on-surface">
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={busy}
              className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest bg-error text-white hover:brightness-110 disabled:opacity-40"
            >
              {busy ? 'Deleting…' : 'Delete account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, activeOrg, credits, gmail, connectGmail, logout } = useSession();
  const [showDelete, setShowDelete] = useState(false);
  const [referral, setReferral] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.referralStats().then(setReferral).catch(() => {});
  }, []);

  const referralLink = referral?.code ? `${window.location.origin}/?ref=${referral.code}` : '';

  function copyReferral() {
    if (!referralLink) return;
    navigator.clipboard?.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function downloadData() {
    try {
      const data = await api.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'scoutsaas-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
  }

  if (!user) return null;

  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative grid-bg">
      <div className="fixed top-[-20%] left-[20%] w-[800px] h-[800px] bg-primary rounded-full blur-[150px] opacity-[0.05] pointer-events-none z-0 animate-glow-drift" />
      <div className="max-w-[820px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col gap-6 lg:gap-8 z-10 relative">

        <header>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-primary text-[22px]">account_circle</span>
            <span className="font-mono text-[11px] text-primary uppercase tracking-widest">Profile</span>
          </div>
          <h1 className="text-[26px] font-bold text-on-surface">Your account</h1>
        </header>

        {/* Identity */}
        <section className="glass-panel-elevated rounded-2xl p-7 flex items-center gap-5">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="w-16 h-16 rounded-full border border-outline-variant" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-inverse-primary flex items-center justify-center text-[24px] font-bold text-[#1000a9]">
              {initial}
            </div>
          )}
          <div className="flex-1">
            <div className="text-[20px] font-bold text-on-surface">{user.name}</div>
            <div className="text-sm text-outline">{user.email}</div>
            <div className="flex items-center gap-2 mt-2">
              {user.role === 'ADMIN' && (
                <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[rgba(192,193,255,0.12)] text-primary border border-[rgba(192,193,255,0.25)]">
                  Platform admin
                </span>
              )}
              {activeOrg && (
                <span className="font-mono text-[10px] uppercase tracking-wider text-outline">
                  {activeOrg.name}{activeOrg.role ? ` · ${activeOrg.role}` : ''}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={logout}
            className="glass-panel hover:bg-surface-container-highest hover:text-error text-on-surface-variant px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            Sign out
          </button>
        </section>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Stat label="Credits" value={credits ?? '—'} accent="text-secondary" />
          <Stat label="Plan" value="Prepaid" />
          <Stat label="Role" value={user.role === 'ADMIN' ? 'Admin' : 'Member'} />
        </div>

        {/* Account settings */}
        <NameSection currentName={user.name} />
        <PasswordSection />

        {/* Gmail connection */}
        <section className="glass-panel rounded-2xl p-7">
          <h2 className="text-[15px] font-bold text-on-surface mb-3">Email sending</h2>
          {gmail?.connected ? (
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="material-symbols-outlined text-[18px] text-[#49de80]">mark_email_read</span>
                <span className="text-on-surface-variant">Connected as <span className="text-on-surface">{gmail.email}</span></span>
              </div>
              {!gmail.canRead && (
                <button
                  onClick={connectGmail}
                  className="text-secondary hover:text-on-surface text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 transition-colors"
                  title="Grant read access so replies auto-stop follow-ups"
                >
                  <span className="material-symbols-outlined text-[16px]">sync_problem</span>
                  Enable reply detection
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-outline">Connect your Gmail to send outreach from your own address.</p>
              <button
                onClick={connectGmail}
                className="bg-primary-container hover:bg-primary text-white px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(73,75,214,0.3)]"
              >
                <span className="material-symbols-outlined text-[16px]">link</span>
                Connect Gmail
              </button>
            </div>
          )}
        </section>

        {/* Share & earn */}
        {referral?.code && (
          <section className="glass-panel rounded-2xl p-7">
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-secondary text-[18px]">redeem</span>
              <h2 className="text-[15px] font-bold text-on-surface">Share &amp; earn credits</h2>
            </div>
            <p className="text-sm text-outline mb-4">
              Invite someone with your link. When they sign up and verify, you get{' '}
              <strong className="text-secondary">15 credits</strong> and they get <strong>10</strong> — up to 2 rewards a day.
            </p>
            <div className="flex gap-2 items-center flex-wrap">
              <input
                readOnly
                value={referralLink}
                onFocus={(e) => e.target.select()}
                className={`${FIELD} flex-1 min-w-[220px] font-mono text-[12px]`}
              />
              <button
                onClick={copyReferral}
                className="btn-primary px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest inline-flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px]">{copied ? 'check' : 'content_copy'}</span>
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="flex items-center gap-6 mt-4 text-[12px] text-outline font-mono uppercase tracking-wider">
              <span>{referral.referredCount} referred</span>
              <span>{referral.creditsEarned} credits earned</span>
            </div>
          </section>
        )}

        {/* Data & privacy */}
        <section className="glass-panel rounded-2xl p-7">
          <h2 className="text-[15px] font-bold text-on-surface mb-3">Data & privacy</h2>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-outline">Download a copy of your account data, or review our policies.</p>
            <button
              onClick={downloadData}
              className="glass-panel hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest inline-flex items-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">download</span> My data
            </button>
          </div>
          <div className="flex items-center gap-4 mt-4 text-[12px]">
            <Link to="/guide" className="text-on-surface-variant hover:text-primary transition-colors">Guide</Link>
            <Link to="/terms" className="text-on-surface-variant hover:text-primary transition-colors">Terms</Link>
            <Link to="/privacy" className="text-on-surface-variant hover:text-primary transition-colors">Privacy</Link>
          </div>
        </section>

        {/* Danger zone */}
        <section className="rounded-2xl p-7 border border-[rgba(255,138,138,0.2)] bg-[rgba(255,138,138,0.04)]">
          <h2 className="text-[15px] font-bold text-error mb-1">Danger zone</h2>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-on-surface-variant">Permanently delete your account and anonymize your data.</p>
            <button
              onClick={() => setShowDelete(true)}
              className="border border-[rgba(255,138,138,0.4)] text-error hover:bg-[rgba(255,138,138,0.1)] px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest inline-flex items-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]">delete_forever</span> Delete account
            </button>
          </div>
        </section>
      </div>

      {showDelete && <DeleteAccountModal onClose={() => setShowDelete(false)} />}
    </div>
  );
}
