import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';
import BuyCreditsModal from '../billing/BuyCreditsModal';
import CreditMeter from '../credits/CreditMeter';
import ThemeToggle from '../ui/ThemeToggle';
import BrandMark from '../ui/BrandMark';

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

function navClass({ isActive }) {
  return isActive
    ? 'flex items-center gap-3 px-5 py-2.5 mx-3 rounded-xl text-primary bg-[rgba(99,102,241,0.1)] border border-[rgba(99,102,241,0.25)]'
    : 'flex items-center gap-3 px-5 py-2.5 mx-3 rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-all duration-200 border border-transparent';
}

export default function Sidebar({ open = false, onClose = () => {} }) {
  const { user, activeOrg, organizations, setActiveOrg, credits, gmail, connectGmail, logout } = useSession();
  const [buyOpen, setBuyOpen] = useState(false);
  const [plan, setPlan] = useState(null);

  useEffect(() => {
    const orgId = activeOrg?.organizationId;
    if (!orgId) return;
    api.getSubscription(orgId).then(setPlan).catch(() => {});
  }, [activeOrg?.organizationId]);

  const navItems = user?.role === 'ADMIN'
    ? [...NAV_ITEMS, { to: '/admin', label: 'Admin', icon: 'shield_person' }]
    : NAV_ITEMS;

  return (
    <nav
      className={`fixed left-0 top-0 h-screen w-[264px] max-w-[85vw] bg-surface/95 backdrop-blur-sm border-r border-outline-variant flex flex-col py-6 z-50 overflow-y-auto transform transition-transform duration-300 ease-out lg:translate-x-0 ${open ? 'translate-x-0 shadow-[0_0_50px_rgba(20,20,20,0.18)]' : '-translate-x-full'}`}
    >
      {/* Logo + mobile close button */}
      <div className="px-6 mb-7 flex items-center gap-3 shrink-0">
        <BrandMark size={40} />
        <div>
          <h1 className="text-[18px] font-extrabold text-on-surface leading-none tracking-tight">ScoutSaaS</h1>
          <p className="font-mono text-[10px] text-primary mt-1 opacity-80 uppercase tracking-[0.2em]">Lead Engine</p>
        </div>
        <ThemeToggle className="ml-auto" />
        <button
          onClick={onClose}
          aria-label="Close menu"
          className="lg:hidden -mr-1 w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high active:scale-95 transition"
        >
          <span className="material-symbols-outlined text-[22px]">close</span>
        </button>
      </div>

      {/* Primary nav */}
      <ul className="space-y-1 shrink-0">
        {navItems.map(({ to, label, icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={navClass} onClick={onClose}>
              {({ isActive }) => (
                <>
                  <span className={`material-symbols-outlined text-[22px] ${isActive ? 'icon-filled' : ''}`}>{icon}</span>
                  <span className={`text-[14px] tracking-wide ${isActive ? 'font-semibold' : ''}`}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      {/* Account cluster — pinned to the bottom; the whole nav scrolls if the viewport is short */}
      <div className="mt-auto pt-6 shrink-0">
        {plan && (
          <div className="px-3 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant bg-surface-container-high rounded-full px-2.5 py-1">
              <span className="material-symbols-outlined text-[13px] text-primary">workspace_premium</span>
              {plan.planName} plan
            </span>
          </div>
        )}
        <div className="px-3 mb-4">
          <CreditMeter balance={credits} onBuy={() => setBuyOpen(true)} compact />
        </div>

        <ul className="space-y-1 mb-1">
          {FOOTER_ITEMS.map(({ to, label, icon }) => (
            <li key={to}>
              <NavLink to={to} className={navClass} onClick={onClose}>
                {({ isActive }) => (
                  <>
                    <span className={`material-symbols-outlined text-[20px] ${isActive ? 'icon-filled' : ''}`}>{icon}</span>
                    <span className="text-[14px] tracking-wide">{label}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>

        {user && (
          <div className="mx-4 mt-3 pt-4 border-t border-outline-variant">
            <div className="px-2 mb-3">
              <div className="text-sm font-semibold text-on-surface truncate">{user.name}</div>
              <div className="text-[11px] text-outline truncate">{user.email}</div>
              {activeOrg && (organizations?.length || 0) > 1 ? (
                <select
                  value={activeOrg.organizationId}
                  onChange={(e) => setActiveOrg(e.target.value)}
                  title="Switch workspace"
                  className="mt-1.5 w-full bg-surface-container-low border border-outline-variant rounded-lg px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-primary focus:border-primary outline-none"
                >
                  {organizations.map((o) => (
                    <option key={o.organizationId} value={o.organizationId}>{o.name}</option>
                  ))}
                </select>
              ) : activeOrg && (
                <div className="font-mono text-[10px] text-primary uppercase tracking-wider mt-1 truncate">{activeOrg.name}</div>
              )}
              {gmail && (
                <div className="mt-2">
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
            </div>
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container-high hover:text-error transition-all duration-200"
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
