import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useSession } from '../context/SessionContext';
import { Spinner, EmptyState } from '../components/ui/index';
import { Reveal } from '../components/ui/motion';

const FUNNEL = [
  { key: 'discovered', label: 'Discovered', icon: 'travel_explore' },
  { key: 'analyzed', label: 'Analyzed', icon: 'auto_awesome' },
  { key: 'contacted', label: 'Contacted', icon: 'mail' },
  { key: 'replied', label: 'Replied', icon: 'mark_email_read' },
  { key: 'won', label: 'Won', icon: 'emoji_events' },
];

function Stat({ icon, label, value }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-outline mb-2">
        <span className="material-symbols-outlined text-[16px] text-primary">{icon}</span>
        {label}
      </div>
      <div className="text-[26px] font-extrabold text-on-surface leading-none">{value ?? 0}</div>
    </div>
  );
}

function Upsell({ planName }) {
  return (
    <div className="max-w-xl mx-auto mt-16 glass rounded-2xl p-8 text-center">
      <span className="material-symbols-outlined text-[40px] text-primary mb-3">groups</span>
      <h2 className="text-[20px] font-bold text-on-surface mb-2">Team performance is an Agency &amp; Scale feature</h2>
      <p className="text-[14px] text-on-surface-variant mb-5">
        Monitor every seat at a glance — who's sending, who's getting replies, and where credits go.
        {planName ? ` You're on ${planName}.` : ''}
      </p>
      <Link to="/settings" className="btn-primary inline-flex px-6 py-2.5 rounded-full text-[12px] font-semibold uppercase tracking-widest">
        Upgrade plan
      </Link>
    </div>
  );
}

export default function PerformancePage() {
  const { activeOrg, hasFeature, subscription } = useSession();
  const orgId = activeOrg?.organizationId;
  const entitled = hasFeature('TEAM_ANALYTICS');
  const isOwner = activeOrg?.role === 'OWNER';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function saveCap(userId, value) {
    const cap = value === '' ? null : Math.max(0, Number(value) || 0);
    setData((d) => ({ ...d, members: d.members.map((m) => (m.userId === userId ? { ...m, monthlyCap: cap } : m)) }));
    try { await api.setMemberCap(orgId, userId, cap); } catch { /* keep optimistic */ }
  }

  const load = useCallback(async () => {
    if (!orgId || !entitled) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      setData(await api.teamPerformance(orgId));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [orgId, entitled]);

  useEffect(() => { load(); }, [load]);

  const funnel = data?.dashboard?.funnel;
  const members = data?.members || [];

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-[1200px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-7 lg:py-10">
        <Reveal as="header" className="mb-6">
          <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
            <span className="material-symbols-outlined text-primary text-[15px]">leaderboard</span>
            Team performance
          </div>
          <h1 className="text-[28px] sm:text-[34px] font-extrabold text-on-surface tracking-[-0.02em] leading-[1.05]">
            How your <span className="text-primary">team</span> is performing.
          </h1>
          <p className="text-[15px] text-on-surface-variant mt-2 max-w-xl leading-relaxed">
            Workspace funnel plus a per-member breakdown of outreach, replies, and credit usage.
          </p>
        </Reveal>

        {!entitled ? (
          <Upsell planName={subscription?.planName} />
        ) : loading ? (
          <div className="flex justify-center py-24"><Spinner size={40} /></div>
        ) : error ? (
          <div className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-error/30 bg-error/10 text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>{error}
          </div>
        ) : (
          <>
            {/* Workspace funnel */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-8">
              {FUNNEL.map((s) => <Stat key={s.key} icon={s.icon} label={s.label} value={funnel?.[s.key]} />)}
            </div>

            {/* Per-member table */}
            <div className="glass rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-on-surface">By team member</h2>
                <span className="text-[11px] font-mono text-outline uppercase tracking-wider">
                  {members.length} seats{isOwner ? ' · set credit caps below' : ''}
                </span>
              </div>
              {members.length === 0 ? (
                <EmptyState icon="group" title="No team activity yet">
                  Once your team starts sending outreach, their performance shows up here.
                </EmptyState>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="text-[11px] font-mono uppercase tracking-wider text-outline border-b border-outline-variant">
                        <th className="text-left font-medium px-5 py-2.5">Member</th>
                        <th className="text-right font-medium px-3 py-2.5">Sent</th>
                        <th className="text-right font-medium px-3 py-2.5">Replied</th>
                        <th className="text-right font-medium px-3 py-2.5">Reply rate</th>
                        <th className="text-right font-medium px-3 py-2.5">Credits used</th>
                        <th className="text-right font-medium px-5 py-2.5">Cap / 30d</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.userId} className="border-b border-outline-variant/50 hover:bg-surface-container transition-colors">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-[#7C3AED] text-white flex items-center justify-center text-[12px] font-bold shrink-0">
                                {(m.name || '?')[0]?.toUpperCase()}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-on-surface font-medium truncate max-w-[220px]">{m.name}</span>
                                <span className="block text-[11px] text-outline uppercase tracking-wider">{m.role}</span>
                              </span>
                            </div>
                          </td>
                          <td className="text-right px-3 py-3 font-mono text-on-surface">{m.sent}</td>
                          <td className="text-right px-3 py-3 font-mono text-success">{m.replied}</td>
                          <td className="text-right px-3 py-3 font-mono text-on-surface-variant">{m.replyRatePct}%</td>
                          <td className="text-right px-3 py-3 font-mono text-secondary">{m.creditsUsed}</td>
                          <td className="text-right px-5 py-3">
                            {isOwner ? (
                              <input
                                type="number"
                                min="0"
                                defaultValue={m.monthlyCap ?? ''}
                                placeholder="∞"
                                onBlur={(e) => { if (String(m.monthlyCap ?? '') !== e.target.value) saveCap(m.userId, e.target.value); }}
                                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                                title="Credits this member may spend per 30 days (blank = unlimited)"
                                className="w-20 bg-surface-container-low border border-outline-variant rounded-lg px-2 py-1 text-[12px] font-mono text-right text-on-surface focus:border-primary outline-none"
                              />
                            ) : (
                              <span className="font-mono text-on-surface-variant">{m.monthlyCap ?? '∞'}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
