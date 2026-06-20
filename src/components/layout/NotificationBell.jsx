import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';

// Fixed display order; a tab only renders if the user actually HAS that category (data-driven),
// so role/plan differences fall out for free — only admins ever receive PLATFORM, only multi-seat
// orgs ever receive TEAM, only senders ever receive OUTREACH.
const CATEGORY_ORDER = ['ACCOUNT', 'OUTREACH', 'TEAM', 'BILLING', 'PLATFORM'];
const CATEGORY_LABEL = { ACCOUNT: 'Account', OUTREACH: 'Outreach', TEAM: 'Team', BILLING: 'Billing', PLATFORM: 'Platform' };
const SEV = {
  INFO: { icon: 'info', cls: 'text-primary' },
  SUCCESS: { icon: 'check_circle', cls: 'text-success' },
  WARNING: { icon: 'warning', cls: 'text-secondary' },
  ERROR: { icon: 'error', cls: 'text-error' },
};

function relTime(iso) {
  if (!iso) return '';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d`;
  return new Date(iso).toLocaleDateString();
}

export default function NotificationBell({ className = '' }) {
  const { status, organizations } = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState({ unread: 0, byCategory: {} });
  const [tab, setTab] = useState('ALL');
  const [items, setItems] = useState([]);
  const [presentCats, setPresentCats] = useState([]);
  const [loading, setLoading] = useState(false);
  const pollRef = useRef(null);

  const orgName = (id) => organizations?.find((o) => o.organizationId === id)?.name;

  async function loadSummary() {
    try { setSummary(await api.alertSummary()); } catch { /* keep */ }
  }

  async function loadItems(cat) {
    setLoading(true);
    try {
      const data = await api.alertList(cat === 'ALL' ? null : cat);
      setItems(data || []);
      if (cat === 'ALL') {
        // Discover which categories exist (incl. all-read ones) so tabs stay stable across switches.
        const cats = new Set((data || []).map((i) => i.category));
        setPresentCats(CATEGORY_ORDER.filter((c) => cats.has(c)));
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  // Poll the badge while signed in.
  useEffect(() => {
    if (status !== 'authenticated') return undefined;
    loadSummary();
    pollRef.current = setInterval(loadSummary, 45000);
    return () => clearInterval(pollRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // (Re)load the list when the drawer opens or the tab changes.
  useEffect(() => {
    if (open) loadItems(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  const tabs = useMemo(() => {
    const has = new Set(presentCats);
    Object.entries(summary.byCategory || {}).forEach(([c, n]) => { if (n > 0) has.add(c); });
    return ['ALL', ...CATEGORY_ORDER.filter((c) => has.has(c))];
  }, [presentCats, summary]);

  async function onItem(it) {
    if (!it.read) {
      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, read: true } : x)));
      try { await api.alertMarkRead(it.id); } catch { /* ignore */ }
      loadSummary();
    }
    if (it.linkPath) { setOpen(false); navigate(it.linkPath); }
  }

  async function markAll() {
    setItems((prev) => prev.map((x) => ({ ...x, read: true })));
    try { await api.alertMarkAllRead(tab === 'ALL' ? null : tab); } catch { /* ignore */ }
    loadSummary();
  }

  if (status !== 'authenticated') return null;
  const unread = summary.unread || 0;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
        className={`relative w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition ${className}`}
      >
        <span className="material-symbols-outlined text-[21px]">notifications</span>
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[90] flex justify-end" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[1px]" />
          <div
            className="relative w-full max-w-[400px] h-full bg-surface border-l border-outline-variant flex flex-col shadow-[0_0_60px_rgba(0,0,0,.4)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-2 px-5 h-16 border-b border-outline-variant shrink-0">
              <span className="material-symbols-outlined text-primary">notifications</span>
              <h3 className="text-[16px] font-bold text-on-surface">Notifications</h3>
              {unread > 0 && (
                <button onClick={markAll} className="ml-auto text-[12px] font-semibold text-primary hover:underline">
                  Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className={`${unread > 0 ? 'ml-2' : 'ml-auto'} w-8 h-8 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high transition`}
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-outline-variant overflow-x-auto no-scrollbar shrink-0">
              {tabs.map((t) => {
                const count = t === 'ALL' ? unread : (summary.byCategory?.[t] || 0);
                return (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                      tab === t ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {t === 'ALL' ? 'All' : CATEGORY_LABEL[t]}
                    {count > 0 && <span className={`text-[10px] ${tab === t ? 'opacity-80' : 'text-error'}`}>{count}</span>}
                  </button>
                );
              })}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {loading && items.length === 0 ? (
                <div className="flex justify-center py-16">
                  <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center px-6 py-20 text-outline">
                  <span className="material-symbols-outlined text-[40px] mb-2 opacity-50">notifications_off</span>
                  <p className="text-[13px]">You're all caught up.</p>
                </div>
              ) : (
                items.map((it) => {
                  const sev = SEV[it.severity] || SEV.INFO;
                  const org = orgName(it.organizationId);
                  return (
                    <button
                      key={it.id}
                      onClick={() => onItem(it)}
                      className={`w-full text-left flex gap-3 px-5 py-3.5 border-b border-outline-variant/60 transition-colors hover:bg-surface-container ${
                        it.read ? '' : 'bg-[rgba(99,102,241,0.05)]'
                      }`}
                    >
                      <span className={`material-symbols-outlined text-[20px] mt-0.5 shrink-0 ${sev.cls}`}>{sev.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={`text-[13.5px] truncate ${it.read ? 'text-on-surface-variant font-medium' : 'text-on-surface font-semibold'}`}>{it.title}</span>
                          {!it.read && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
                          <span className="ml-auto text-[11px] text-outline shrink-0">{relTime(it.createdAt)}</span>
                        </span>
                        {it.body && <span className="block text-[12.5px] text-on-surface-variant mt-0.5 line-clamp-2">{it.body}</span>}
                        {org && (
                          <span className="inline-block mt-1.5 text-[10px] font-mono uppercase tracking-wider text-outline bg-surface-container-high rounded px-1.5 py-0.5">{org}</span>
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
