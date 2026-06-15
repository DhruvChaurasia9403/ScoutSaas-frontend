import { useEffect, useState } from 'react';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';

const STAGE_LABELS = {
  NEW: 'New', CONTACTED: 'Contacted', QUALIFIED: 'Qualified',
  PROPOSAL_SENT: 'Proposal', WON: 'Won', LOST: 'Lost',
};
const STAGE_ORDER = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT', 'WON', 'LOST'];

function pct(value, base) {
  if (!base) return null;
  return Math.round((value / base) * 100);
}

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="glass-panel rounded-xl p-5">
      <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">{label}</div>
      <div className={`text-[28px] font-bold leading-none ${accent || 'text-on-surface'}`}>{value}</div>
      {sub && <div className="text-xs text-outline mt-1.5">{sub}</div>}
    </div>
  );
}

export default function AnalyticsPage() {
  const { activeOrg } = useSession();
  const orgId = activeOrg?.organizationId;

  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    if (!orgId) return;
    setStatus('loading');
    let active = true;
    api.getAnalytics(orgId)
      .then((d) => { if (active) { setData(d); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [orgId]);

  const funnel = data?.funnel;
  const steps = funnel
    ? [
        { label: 'Discovered', value: funnel.discovered, icon: 'travel_explore' },
        { label: 'Analyzed', value: funnel.analyzed, icon: 'auto_awesome' },
        { label: 'Contacted', value: funnel.contacted, icon: 'mail' },
        { label: 'Replied', value: funnel.replied, icon: 'mark_email_read' },
        { label: 'Won', value: funnel.won, icon: 'emoji_events' },
      ]
    : [];
  const funnelMax = Math.max(funnel?.discovered || 0, 1);

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative grid-bg">
      <div className="fixed top-[-20%] left-[20%] w-[800px] h-[800px] bg-primary rounded-full blur-[150px] opacity-[0.07] pointer-events-none z-0 animate-glow-drift" />
      <div className="max-w-[1100px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col gap-6 lg:gap-8 z-10 relative">

        <header>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-primary text-[22px]">monitoring</span>
            <span className="font-mono text-[11px] text-primary uppercase tracking-widest">Analytics</span>
          </div>
          <h1 className="text-[26px] font-bold text-on-surface">Your pipeline at a glance</h1>
        </header>

        {status === 'loading' && (
          <div className="flex items-center justify-center py-20 text-outline">
            <span className="material-symbols-outlined text-[36px] animate-spin text-primary">progress_activity</span>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-center gap-3 px-4 py-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>Couldn’t load analytics. Try again shortly.</span>
          </div>
        )}

        {status === 'ready' && data && (
          <>
            {/* Funnel */}
            <section className="glass-panel-elevated rounded-2xl p-7">
              <span className="font-mono text-[11px] text-outline uppercase tracking-wider block mb-5">Lead funnel</span>
              <div className="flex flex-col gap-3">
                {steps.map((step, i) => {
                  const widthPct = Math.max((step.value / funnelMax) * 100, step.value > 0 ? 6 : 0);
                  const conv = i > 0 ? pct(step.value, steps[i - 1].value) : null;
                  return (
                    <div key={step.label} className="flex items-center gap-4">
                      <div className="w-28 flex items-center gap-2 shrink-0">
                        <span className="material-symbols-outlined text-[18px] text-primary">{step.icon}</span>
                        <span className="text-sm text-on-surface-variant">{step.label}</span>
                      </div>
                      <div className="flex-1 h-9 rounded-lg bg-[rgba(255,255,255,0.03)] overflow-hidden relative">
                        <div
                          className="h-full bg-gradient-to-r from-primary to-inverse-primary rounded-lg transition-all duration-700 ease-out"
                          style={{ width: `${widthPct}%` }}
                        />
                        <span className="absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-on-surface">
                          {step.value}
                        </span>
                      </div>
                      <div className="w-14 text-right text-xs text-outline shrink-0">
                        {conv != null ? `${conv}%` : ''}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Cards row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Credits" value={data.creditBalance} sub="current balance" accent="text-secondary" />
              <StatCard label="Proposals" value={data.proposals.total} sub={`${data.proposals.sent} sent`} />
              <StatCard
                label="Accepted"
                value={data.proposals.accepted}
                sub={data.proposals.sent ? `${pct(data.proposals.accepted, data.proposals.sent)}% of sent` : '—'}
                accent="text-[#49de80]"
              />
              <StatCard
                label="Reply rate"
                value={funnel.contacted ? `${pct(funnel.replied, funnel.contacted)}%` : '—'}
                sub={`${funnel.replied} of ${funnel.contacted}`}
              />
            </div>

            {/* Pipeline by stage */}
            <section className="glass-panel rounded-2xl p-7">
              <span className="font-mono text-[11px] text-outline uppercase tracking-wider block mb-5">Pipeline by stage</span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {STAGE_ORDER.map((stage) => (
                  <div key={stage} className="glass-panel rounded-lg p-4 text-center">
                    <div className="text-[24px] font-bold text-gradient leading-none">
                      {data.pipelineByStage?.[stage] ?? 0}
                    </div>
                    <div className="font-mono text-[10px] text-outline uppercase tracking-wider mt-1.5">
                      {STAGE_LABELS[stage]}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
