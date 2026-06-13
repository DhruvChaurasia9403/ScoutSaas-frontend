import { useSession } from '../context/SessionContext';

function Stat({ label, value, accent }) {
  return (
    <div className="glass-panel rounded-xl p-5">
      <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">{label}</div>
      <div className={`text-[22px] font-bold leading-none ${accent || 'text-on-surface'}`}>{value}</div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, activeOrg, credits, gmail, connectGmail, logout } = useSession();
  if (!user) return null;

  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto relative grid-bg">
      <div className="fixed top-[-20%] left-[20%] w-[800px] h-[800px] bg-primary rounded-full blur-[150px] opacity-[0.07] pointer-events-none z-0 animate-glow-drift" />
      <div className="max-w-[820px] mx-auto w-full px-10 py-8 flex flex-col gap-8 z-10 relative">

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
            <img src={user.avatarUrl} alt="" className="w-16 h-16 rounded-full border border-[rgba(255,255,255,0.12)]" />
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
            className="glass-panel hover:bg-[rgba(255,255,255,0.08)] hover:text-error text-on-surface-variant px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 transition-colors"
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
                className="bg-inverse-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(73,75,214,0.3)]"
              >
                <span className="material-symbols-outlined text-[16px]">link</span>
                Connect Gmail
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
