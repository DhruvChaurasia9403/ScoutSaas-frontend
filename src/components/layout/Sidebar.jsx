import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSession } from '../../context/SessionContext';
import BuyCreditsModal from '../billing/BuyCreditsModal';

const NAV_ITEMS = [
  { to: '/', label: 'Lead Engine', icon: 'rocket_launch', end: true },
  { to: '/inbox', label: 'Outbound Inbox', icon: 'forward_to_inbox' },
  { to: '/analytics', label: 'Analytics', icon: 'monitoring' },
];

const FOOTER_ITEMS = [
  { to: '/profile', label: 'Profile', icon: 'account_circle' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

export default function Sidebar() {
  const { user, activeOrg, credits, gmail, connectGmail, logout } = useSession();
  const [buyOpen, setBuyOpen] = useState(false);

  const navItems = user?.role === 'ADMIN'
    ? [...NAV_ITEMS, { to: '/admin', label: 'Admin', icon: 'shield_person' }]
    : NAV_ITEMS;

  return (
    <nav className="fixed left-0 top-0 h-screen w-[260px] bg-[rgba(255,255,255,0.03)] backdrop-blur-[20px] border-r border-[rgba(255,255,255,0.08)] shadow-2xl flex flex-col justify-between py-6 z-50">
      <div>
        {/* Logo */}
        <div className="px-6 mb-10 flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-inverse-primary flex items-center justify-center shadow-[0_0_15px_rgba(192,193,255,0.4)] shrink-0">
            <span className="material-symbols-outlined icon-filled text-[20px] text-[#1000a9]">bolt</span>
          </div>
          <div>
            <h1 className="text-[18px] font-bold text-on-surface leading-none tracking-tight">ScoutSaaS</h1>
            <p className="font-mono text-[11px] text-primary mt-1 opacity-80 uppercase tracking-widest">Lead Engine</p>
          </div>
        </div>

        {/* Main Nav */}
        <ul className="space-y-1">
          {navItems.map(({ to, label, icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  isActive
                    ? 'flex items-center gap-3 px-6 py-4 text-primary border-l-2 border-primary bg-[rgba(192,193,255,0.05)] shadow-[inset_10px_0_15px_-10px_rgba(192,193,255,0.2)]'
                    : 'flex items-center gap-3 px-6 py-4 text-on-surface-variant hover:bg-[rgba(255,255,255,0.05)] hover:text-on-surface transition-all duration-200'
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`material-symbols-outlined ${isActive ? 'icon-filled' : ''}`}>{icon}</span>
                    <span className={`text-[15px] tracking-wide ${isActive ? 'font-semibold' : ''}`}>{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer */}
      <div>
        <ul className="space-y-1">
          {FOOTER_ITEMS.map(({ to, label, icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className="flex items-center gap-3 px-6 py-3 text-on-surface-variant hover:bg-[rgba(255,255,255,0.05)] hover:text-on-surface transition-all duration-200"
              >
                <span className="material-symbols-outlined">{icon}</span>
                <span className="text-[15px] tracking-wide">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        {/* Signed-in user */}
        {user && (
          <div className="mx-4 mt-4 pt-4 border-t border-[rgba(255,255,255,0.08)]">
            <div className="px-2 mb-3">
              <div className="text-sm font-semibold text-on-surface truncate">{user.name}</div>
              <div className="text-[11px] text-outline truncate">{user.email}</div>
              {activeOrg && (
                <div className="font-mono text-[10px] text-primary uppercase tracking-wider mt-1 truncate">
                  {activeOrg.name}
                </div>
              )}
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                {credits != null && (
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[rgba(233,195,73,0.1)] text-secondary border border-[rgba(233,195,73,0.2)] text-[11px] font-mono">
                    <span className="material-symbols-outlined text-[14px]">bolt</span>
                    {credits} credits
                  </div>
                )}
                <button
                  onClick={() => setBuyOpen(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[rgba(192,193,255,0.1)] text-primary border border-[rgba(192,193,255,0.2)] text-[11px] font-mono hover:bg-[rgba(192,193,255,0.18)] transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]">add</span>
                  Buy credits
                </button>
              </div>
              {gmail && (
                <div className="mt-2">
                  {gmail.connected ? (
                    <div className="flex flex-col gap-1">
                      <div className="inline-flex items-center gap-1 text-[11px] text-[#49de80] font-mono" title={gmail.email}>
                        <span className="material-symbols-outlined text-[14px]">mark_email_read</span>
                        Gmail connected
                      </div>
                      {!gmail.canRead && (
                        <button
                          onClick={connectGmail}
                          title="Grant read access so replies auto-stop follow-ups"
                          className="inline-flex items-center gap-1 text-[10px] text-secondary hover:text-on-surface font-mono transition-colors text-left"
                        >
                          <span className="material-symbols-outlined text-[12px]">sync_problem</span>
                          Enable reply detection
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={connectGmail}
                      className="inline-flex items-center gap-1 text-[11px] text-primary hover:text-on-surface font-mono transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]">link</span>
                      Connect Gmail
                    </button>
                  )}
                </div>
              )}
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-2 py-2 rounded text-on-surface-variant hover:bg-[rgba(255,255,255,0.05)] hover:text-error transition-all duration-200"
            >
              <span className="material-symbols-outlined text-[20px]">logout</span>
              <span className="text-[14px] tracking-wide">Sign out</span>
            </button>
          </div>
        )}
      </div>

      <BuyCreditsModal open={buyOpen} onClose={() => setBuyOpen(false)} />
    </nav>
  );
}
