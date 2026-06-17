import { useEffect, useMemo, useState } from 'react';
import { useLeads } from '../hooks/useLeads';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';
import {
  GlowCard, Button, IndustryBadge, ContactIcon, SkeletonRow, StageBadge, Pagination, EmptyState,
} from '../components/ui/index';
import { Reveal, AnimatedNumber } from '../components/ui/motion';
import PlaceAutocomplete from '../components/discovery/PlaceAutocomplete';
import NicheSelect from '../components/discovery/NicheSelect';
import BulkSendPanel from '../components/discovery/BulkSendPanel';
import IntelDrawer from '../components/leads/IntelDrawer';
import StarButton from '../components/leads/StarButton';
import BuyCreditsModal from '../components/billing/BuyCreditsModal';

const SKELETON_COUNT = 6;

export default function LeadEnginePage() {
  const { credits, activeOrg } = useSession();
  const [city, setCity] = useState('');
  const [place, setPlace] = useState({ country: null, state: null });
  const [niches, setNiches] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [config, setConfig] = useState({ searchCost: 2, resultsPerRun: 20 });

  const [maxRoster, setMaxRoster] = useState(null);

  const {
    leads, total, page, totalPages, loading, running, error, lastRun, stageFilter,
    runDiscovery, loadPage, reload, patchLead, filterByStage, removeLead,
  } = useLeads();

  useEffect(() => {
    api.discoveryConfig().then(setConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (activeOrg?.organizationId) {
      api.getSubscription(activeOrg.organizationId).then((s) => setMaxRoster(s?.maxRoster ?? null)).catch(() => {});
    }
  }, [activeOrg?.organizationId]);

  // Roster cap: warn near the limit, hard-stop at it.
  const rosterFull = maxRoster != null && total >= maxRoster;
  const rosterNearFull = maxRoster != null && !rosterFull && total >= maxRoster - 10;

  const insufficientCredits = credits != null && credits < config.searchCost;
  const canRun = city.trim() && niches.length > 0 && !running && !insufficientCredits;

  const disabledReason = useMemo(() => {
    if (running) return 'Running…';
    if (!city.trim()) return 'Enter a city';
    if (niches.length === 0) return 'Select at least one niche';
    if (insufficientCredits) return `Needs ${config.searchCost} credits`;
    return null;
  }, [running, city, niches, insufficientCredits, config.searchCost]);

  function handleRun() {
    if (!canRun) return;
    runDiscovery({ city, country: place.country, state: place.state, niches });
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative bg-background">
      {/* faint ambient wash, top-right */}
      <div className="pointer-events-none absolute -top-32 right-[-10%] w-[680px] h-[680px] rounded-full z-0"
        style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.06), transparent 70%)' }} />

      <div className="max-w-[1320px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-7 lg:py-10 flex flex-col gap-7 z-10 relative">
        {/* ── Header ── */}
        <Reveal as="header" className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
              <span className="material-symbols-outlined text-primary text-[15px]">rocket_launch</span>
              Lead Engine
            </div>
            <h1 className="text-[28px] sm:text-[36px] font-extrabold text-on-surface tracking-[-0.02em] leading-[1.05]">
              Discover clients who <span className="text-primary">need you.</span>
            </h1>
            <p className="text-[15px] text-on-surface-variant mt-2 max-w-xl leading-relaxed">
              Pick a city and your niches — we surface up to {config.resultsPerRun} contactable, fairly-distributed businesses per run.
            </p>
          </div>
        </Reveal>

        {/* ── Command bar (search) ── */}
        <Reveal delay={60}>
          <div className="relative rounded-3xl border border-outline-variant bg-surface-container-low p-5 sm:p-6 shadow-[0_24px_60px_-40px_rgba(20,20,20,0.3)] overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-[#7C3AED] to-tertiary opacity-80" />
            <div className="flex flex-col gap-5">
              <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                <PlaceAutocomplete
                  value={city}
                  onChange={setCity}
                  onSelect={(s) => { setCity(s.city); setPlace({ country: s.country, state: s.state }); }}
                  onEnter={handleRun}
                  disabled={running}
                />
                <Button
                  onClick={handleRun}
                  disabled={!canRun}
                  loading={running}
                  size="lg"
                  icon={running ? undefined : 'auto_awesome'}
                  title={disabledReason || 'Run extraction'}
                  className="shrink-0 w-full md:w-auto"
                >
                  {running ? 'Extracting…' : 'Run extraction'}
                </Button>
              </div>

              <NicheSelect value={niches} onChange={setNiches} disabled={running} />

              <div className="flex items-center justify-between flex-wrap gap-3 border-t border-outline-variant pt-4">
                <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px] text-secondary">bolt</span>
                  Each run costs <span className="text-secondary font-semibold">{config.searchCost} credits</span>
                  <span className="text-outline">·</span>
                  refunded automatically if nothing new is found
                </div>
                {disabledReason && !running && (
                  <div className="flex items-center gap-2 text-[12px] text-outline">
                    <span className="material-symbols-outlined text-[16px]">info</span>
                    {disabledReason}
                    {insufficientCredits && (
                      <button onClick={() => setBuyOpen(true)} className="text-secondary hover:underline font-semibold ml-1">
                        Top up
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Reveal>

        {/* ── Bulk auto-send ── */}
        <Reveal delay={90}><BulkSendPanel initialStage={stageFilter} /></Reveal>

        {/* ── Run result / error banners ── */}
        {lastRun && (
          <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl border border-success/30 bg-success/10 text-success text-sm animate-fadeIn">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span className="text-success">
              <strong>{lastRun.label}</strong> — added <strong>{lastRun.summary.addedToOrg}</strong> new lead{lastRun.summary.addedToOrg === 1 ? '' : 's'} to your roster
              <span className="opacity-70"> ({lastRun.summary.found} businesses scanned)</span>
              {lastRun.summary.addedToOrg === 0 && <span className="opacity-70"> — credits refunded</span>}
            </span>
          </div>
        )}
        {error && (
          <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl border border-error/30 bg-error/10 text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span className="text-error">{error}</span>
            {insufficientCredits && (
              <button onClick={() => setBuyOpen(true)} className="ml-auto text-secondary hover:underline font-semibold">Buy credits</button>
            )}
          </div>
        )}

        {/* ── Metrics ── */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <StatCard delay={0} label="Leads in pipeline" icon="groups" accent="primary" sub="across all niches" subIcon="hub" numeric={total} />
          <StatCard delay={70} label="Last run" icon="bolt" accent="secondary"
            sub={lastRun ? `${lastRun.summary.found} scanned` : 'run a search'} subIcon="travel_explore"
            display={lastRun ? `+${lastRun.summary.addedToOrg}` : '—'} />
          <StatCard delay={140} label="Per run" icon="filter_center_focus" accent="success" sub="contactable · distributed" subIcon="verified" numeric={config.resultsPerRun} />
        </section>

        {/* ── Roster-cap banner ── */}
        {(rosterNearFull || rosterFull) && (
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl border text-sm ${rosterFull ? 'border-error/30 bg-error/10 text-error' : 'border-secondary/30 bg-secondary/10 text-secondary'}`}>
            <span className="material-symbols-outlined text-[18px]">{rosterFull ? 'inventory_2' : 'warning'}</span>
            <span>
              {rosterFull
                ? `Your roster is full (${total}/${maxRoster}). Remove leads you're done with to discover more — or upgrade your plan.`
                : `Roster almost full (${total}/${maxRoster}). Clear out leads you've finished with to keep discovering.`}
            </span>
            <button onClick={() => setBuyOpen(true)} className="ml-auto text-on-surface-variant hover:underline font-semibold shrink-0">Upgrade</button>
          </div>
        )}

        {/* ── Roster ── */}
        <Reveal delay={40} className="rounded-2xl border border-outline-variant bg-surface-container-low overflow-hidden shadow-[0_24px_60px_-44px_rgba(20,20,20,0.3)]">
          <div className="px-5 sm:px-6 py-4 border-b border-outline-variant flex justify-between items-center gap-4 flex-wrap">
            <h2 className="text-[16px] font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">table_rows</span>
              Target roster
              <span className="ml-1 text-[12px] font-semibold text-on-surface-variant bg-surface-container-high rounded-full px-2 py-0.5">{maxRoster ? `${total.toLocaleString()} / ${maxRoster.toLocaleString()}` : total.toLocaleString()}</span>
            </h2>
            <div className="flex items-center gap-3">
              <select
                value={stageFilter || ''}
                onChange={(e) => filterByStage(e.target.value || null)}
                title="Filter the roster by pipeline stage"
                className="bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-1.5 text-[12px] text-on-surface focus:border-primary outline-none focus:ring-0"
              >
                <option value="">All stages</option>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="PROPOSAL_SENT">Proposal</option>
                <option value="WON">Won</option>
                <option value="LOST">Lost</option>
              </select>
              <Pagination page={page} totalPages={totalPages} total={total} onPage={loadPage} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="font-mono text-[10px] text-outline uppercase tracking-[0.12em] border-b border-outline-variant bg-surface-container">
                  <th className="px-5 sm:px-6 py-3.5 font-medium">Company</th>
                  <th className="px-6 py-3.5 font-medium">Niche</th>
                  <th className="px-6 py-3.5 font-medium">Location</th>
                  <th className="px-6 py-3.5 font-medium">Stage</th>
                  <th className="px-6 py-3.5 font-medium">Contact</th>
                  <th className="px-6 py-3.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {loading ? (
                  Array.from({ length: SKELETON_COUNT }).map((_, i) => <SkeletonRow key={i} />)
                ) : leads.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <EmptyState icon="travel_explore" title="No leads yet">
                        Pick a city and your target niches above, then run an extraction to populate your roster.
                      </EmptyState>
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className="group relative cursor-pointer transition-colors hover:bg-surface-container"
                    >
                      <td className="px-5 sm:px-6 py-4 relative">
                        <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="font-semibold text-on-surface group-hover:text-primary transition-colors">{lead.companyName}</div>
                        {lead.website && (
                          <div className="text-[11px] text-outline font-mono mt-0.5 truncate max-w-[220px]">{lead.website.replace(/^https?:\/\//, '')}</div>
                        )}
                      </td>
                      <td className="px-6 py-4"><IndustryBadge industry={lead.industry} /></td>
                      <td className="px-6 py-4 text-on-surface-variant text-[13px]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
                          {lead.address}
                        </span>
                      </td>
                      <td className="px-6 py-4"><StageBadge stage={lead.stage} /></td>
                      <td className="px-6 py-4">
                        <div className="flex gap-1.5">
                          <ContactIcon icon="mail" active={lead.hasEmail} title={lead.hasEmail ? lead.email : 'No email'} />
                          <ContactIcon icon="call" active={lead.hasPhone} title={lead.hasPhone ? lead.phone : 'No phone'} />
                          <ContactIcon icon="language" active={lead.hasWebsite} title={lead.hasWebsite ? lead.website : 'No website'} />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <StarButton
                            orgLeadId={lead.orgLeadId}
                            saved={lead.saved}
                            onToggled={(next) => patchLead(lead.id, { saved: next })}
                          />
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelectedLead(lead); }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-variant text-[12px] font-semibold text-on-surface-variant group-hover:border-primary group-hover:text-primary group-hover:bg-[rgba(99,102,241,0.06)] transition-all"
                          >
                            Inspect
                            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); if (window.confirm(`Remove ${lead.companyName} from your roster? This frees a slot.`)) removeLead(lead.id); }}
                            title="Remove from roster"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-transparent text-outline hover:border-error/30 hover:text-error hover:bg-error/10 transition-all"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && leads.length > 0 && (
            <div className="px-6 py-3 border-t border-outline-variant flex justify-end">
              <Pagination page={page} totalPages={totalPages} total={total} onPage={loadPage} />
            </div>
          )}
        </Reveal>
      </div>

      <IntelDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} onChanged={reload} />
      <BuyCreditsModal open={buyOpen} onClose={() => setBuyOpen(false)} />
    </div>
  );
}

// Animated, hover-lifting stat card.
function StatCard({ label, icon, accent, sub, subIcon, numeric, display, delay = 0 }) {
  const color = accent === 'secondary' ? 'text-secondary' : accent === 'success' ? 'text-success' : 'text-primary';
  const ring = accent === 'secondary' ? 'bg-secondary/15' : accent === 'success' ? 'bg-success/15' : 'bg-[rgba(99,102,241,0.1)]';
  return (
    <Reveal delay={delay}>
      <GlowCard className="rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-1">
        <div className="flex justify-between items-start mb-4 relative z-[2]">
          <span className="font-mono text-[11px] text-outline uppercase tracking-wider">{label}</span>
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${ring}`}>
            <span className={`material-symbols-outlined text-[20px] ${color}`}>{icon}</span>
          </span>
        </div>
        <div className="text-[38px] font-extrabold leading-none text-on-surface relative z-[2]">
          {numeric != null ? <AnimatedNumber value={numeric} /> : display}
        </div>
        {sub && (
          <div className="mt-2.5 text-[13px] text-on-surface-variant flex items-center gap-1.5 relative z-[2]">
            {subIcon && <span className={`material-symbols-outlined text-[16px] ${color}`}>{subIcon}</span>}
            <span>{sub}</span>
          </div>
        )}
      </GlowCard>
    </Reveal>
  );
}
