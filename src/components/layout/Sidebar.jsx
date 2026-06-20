import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';
import BuyCreditsModal from '../billing/BuyCreditsModal';
import CreditMeter from '../credits/CreditMeter';
import ThemeToggle from '../ui/ThemeToggle';
import BrandMark from '../ui/BrandMark';
import NotificationBell from './NotificationBell';
import FeedbackButton from './FeedbackButton';

const NAV_ITEMS = [
  { to: '/', label: 'Lead Engine', icon: 'rocket_launch', end: true },
  { to: '/pipeline', label: 'Pipeline', icon: 'view_kanban' },
  { to: '/saved', label: 'Saved', icon: 'bookmark' },
  { to: '/inbox', label: 'Outbound Inbox', icon: 'forward_to_inbox' },
  { to: '/analytics', label: 'Analytics', icon: 'monitoring' },
];

const FOOTER_ITEMS = [
  { to: '/profile', label: 'Profile', icon: 'account_circle' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
];

/** One nav row — consistent rhythm, a filled pill + left accent bar when active. */
function NavItem({ to, label, icon, end, onClose }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClose}
      className={({ isActive }) =>
        `group relative flex items-center gap-3 mx-2.5 px-3 py-2.5 rounded-xl text-[14px] transition-all duration-200 ${
          isActive
            ? 'text-primary bg-[rgba(99,102,241,0.10)] font-semibold'
            : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary" />}
          <span className={`material-symbols-outlined text-[21px] ${isActive ? 'icon-filled' : ''}`}>{icon}</span>
          <span className="tracking-wide truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar({ open = false, onClose = () => {} }) {
  const { user, activeOrg, organizations, setActiveOrg, credits, gmail, connectGmail, logout, hasFeature } = useSession();
  const [buyOpen, setBuyOpen] = useState(false);
  const [plan, setPlan] = useState(null);
  const [logoSpin, setLogoSpin] = useState(false);

  useEffect(() => {
    const orgId = activeOrg?.organizationId;
    if (!orgId) return;
    api.getSubscription(orgId).then(setPlan).catch(() => {});
  }, [activeOrg?.organizationId]);

  // The agency/scale team Admin console — only for the workspace OWNER/ADMIN (agents never see it),
  // and only when the plan unlocks it. Distinct from the platform-operator "Admin (Platform)".
  const orgRole = activeOrg?.role;
  const canManageTeam = hasFeature?.('TEAM_ANALYTICS') && (orgRole === 'OWNER' || orgRole === 'ADMIN');
  const navItems = [
    ...NAV_ITEMS,
    ...(canManageTeam ? [{ to: '/performance', label: 'Admin', icon: 'shield_person' }] : []),
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Admin (Platform)', icon: 'shield_person' }] : []),
  ];
  const multiOrg = activeOrg && (organizations?.length || 0) > 1;

  return (
    <nav
      className={`fixed left-0 top-0 h-screen w-[264px] max-w-[85vw] bg-surface/95 backdrop-blur-sm border-r border-outline-variant flex flex-col z-50 overflow-y-auto transform transition-transform duration-300 ease-out lg:translate-x-0 ${open ? 'translate-x-0 shadow-[0_0_50px_rgba(20,20,20,0.18)]' : '-translate-x-full'}`}
    >
      {/* ── Brand header ── */}
      <div className="px-4 pt-5 pb-6 flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setLogoSpin(true)}
          aria-label="ScoutSaaS"
          className="rounded-xl active:scale-90 transition-transform"
        >
          <span className={logoSpin ? 'logo-tap inline-block' : 'inline-block'} onAnimationEnd={() => setLogoSpin(false)}>
            <BrandMark size={38} />
          </span>
        </button>
        <div className="leading-none min-w-0">
          <h1 className="text-[17px] font-extrabold text-on-surface tracking-tight">ScoutSaaS</h1>
          <p className="font-mono text-[9.5px] text-primary mt-1 opacity-80 uppercase tracking-[0.22em]">Lead Engine</p>
        </div>
        <div className="ml-auto flex items-center gap-0.5">
          {/* Bell here serves desktop (the rail is always visible); mobile uses the top-bar bell. */}
          <NotificationBell className="hidden lg:flex" />
          <ThemeToggle />
        </div>
        <button
          onClick={onClose}
          aria-label="Close menu"
          className="lg:hidden -mr-1 w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high active:scale-95 transition"
        >
          <span className="material-symbols-outlined text-[22px]">close</span>
        </button>
      </div>

      {/* ── Primary nav ── */}
      <ul className="space-y-0.5 shrink-0">
        {navItems.map((item) => (
          <li key={item.to}><NavItem {...item} onClose={onClose} /></li>
        ))}
      </ul>

      {/* ── Account cluster (pinned to the bottom; scrolls on short viewports) ── */}
      <div className="mt-auto pt-5">
        {/* Plan + credits in one tidy card */}
        <div className="mx-3 mb-3 rounded-2xl border border-outline-variant bg-surface-container-low p-3">
          {plan && (
            <div className="flex items-center gap-1.5 mb-2.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
              <span className="material-symbols-outlined text-[14px] text-primary">workspace_premium</span>
              {plan.planName} plan
            </div>
          )}
          <CreditMeter balance={credits} onBuy={() => setBuyOpen(true)} compact />
        </div>

        {/* Secondary nav */}
        <ul className="space-y-0.5">
          {FOOTER_ITEMS.map((item) => (
            <li key={item.to}><NavItem {...item} onClose={onClose} /></li>
          ))}
        </ul>

        {/* Account */}
        {user && (
          <div className="mx-3 mt-3 mb-4 pt-3 border-t border-outline-variant">
            <div className="flex items-center gap-2.5 px-1">
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-[#7C3AED] text-white flex items-center justify-center text-[14px] font-bold shrink-0">
                {(user.name || user.email || '?')[0]?.toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-on-surface truncate">{user.name}</div>
                <div className="text-[11px] text-outline truncate">{user.email}</div>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-error/10 hover:text-error transition shrink-0"
              >
                <span className="material-symbols-outlined text-[19px]">logout</span>
              </button>
            </div>

            {multiOrg ? (
              <select
                value={activeOrg.organizationId}
                onChange={(e) => setActiveOrg(e.target.value)}
                title="Switch workspace"
                className="mt-2.5 w-full bg-surface-container border border-outline-variant rounded-lg px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider text-primary focus:border-primary outline-none"
              >
                {organizations.map((o) => (
                  <option key={o.organizationId} value={o.organizationId}>{o.name}</option>
                ))}
              </select>
            ) : activeOrg && (
              <div className="mt-2 px-1 font-mono text-[10px] text-on-surface-variant uppercase tracking-wider truncate">{activeOrg.name}</div>
            )}

            {gmail && (
              <div className="mt-2 px-1">
                {gmail.connected ? (
                  <div className="flex flex-col gap-1">
                    <div className="inline-flex items-center gap-1 text-[11px] text-success font-mono" title={gmail.email}>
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
            <div className="mt-3 pt-3 border-t border-outline-variant">
              <FeedbackButton />
            </div>
          </div>
        )}
      </div>

      <BuyCreditsModal open={buyOpen} onClose={() => setBuyOpen(false)} />
    </nav>
  );
}
