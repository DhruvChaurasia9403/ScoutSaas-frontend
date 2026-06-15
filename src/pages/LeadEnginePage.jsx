import { useEffect, useMemo, useState } from 'react';
import { useLeads } from '../hooks/useLeads';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';
import {
  GlowCard, Button, IndustryBadge, ContactIcon, SkeletonRow, StageBadge, Pagination, EmptyState,
} from '../components/ui/index';
import PlaceAutocomplete from '../components/discovery/PlaceAutocomplete';
import NicheSelect from '../components/discovery/NicheSelect';
import BulkSendPanel from '../components/discovery/BulkSendPanel';
import IntelDrawer from '../components/leads/IntelDrawer';
import BuyCreditsModal from '../components/billing/BuyCreditsModal';

const SKELETON_COUNT = 6;

export default function LeadEnginePage() {
  const { credits } = useSession();
  const [city, setCity] = useState('');
  const [place, setPlace] = useState({ country: null, state: null });
  const [niches, setNiches] = useState([]);
  const [selectedLead, setSelectedLead] = useState(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [config, setConfig] = useState({ searchCost: 2, resultsPerRun: 20 });

  const {
    leads, total, page, totalPages, loading, running, error, lastRun,
    runDiscovery, loadPage, reload,
  } = useLeads();

  useEffect(() => {
    api.discoveryConfig().then(setConfig).catch(() => {});
  }, []);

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
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative grid-bg">
      <div className="fixed top-[-20%] left-[24%] w-[820px] h-[820px] bg-primary-container rounded-full blur-[160px] opacity-[0.08] pointer-events-none z-0 animate-glow-drift" />

      <div className="max-w-[1480px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col gap-6 lg:gap-7 z-10 relative">
        {/* ── Header ── */}
        <header className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-primary text-[20px]">rocket_launch</span>
              <span className="font-mono text-[11px] text-primary uppercase tracking-[0.25em]">Lead Engine</span>
            </div>
            <h1 className="text-[22px] sm:text-[30px] font-extrabold text-on-surface tracking-tight">Discover clients who need you</h1>
            <p className="text-sm text-outline mt-1">
              Pick a city and your niches — we surface up to {config.resultsPerRun} contactable, fairly-distributed businesses per run.
            </p>
          </div>
        </header>

        {/* ── Search Console ── */}
        <GlowCard className="rounded-3xl p-6 flex flex-col gap-5">
          <div className="relative z-[2] flex flex-col gap-5">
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

            <div className="flex items-center justify-between flex-wrap gap-3 border-t border-white/[0.06] pt-4">
              <div className="flex items-center gap-2 text-[12px] text-outline">
                <span className="material-symbols-outlined text-[16px] text-secondary">bolt</span>
                Each run costs <span className="text-secondary font-semibold">{config.searchCost} credits</span>
                <span className="opacity-50">·</span>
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
        </GlowCard>

        {/* ── Bulk auto-send ── */}
        <BulkSendPanel />

        {/* ── Run result banner ── */}
        {lastRun && (
          <div className="flex items-center gap-3 px-5 py-3 glass rounded-xl border border-[rgba(52,211,153,0.2)] text-success text-sm animate-fadeIn">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            <span className="text-on-surface">
              <strong>{lastRun.label}</strong> — added <strong>{lastRun.summary.addedToOrg}</strong> new lead{lastRun.summary.addedToOrg === 1 ? '' : 's'} to your roster
              <span className="text-outline"> ({lastRun.summary.found} businesses scanned)</span>
              {lastRun.summary.addedToOrg === 0 && <span className="text-outline"> — credits refunded</span>}
            </span>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="flex items-center gap-3 px-5 py-3 glass rounded-xl border border-[rgba(255,138,138,0.25)] text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
            {insufficientCredits && (
              <button onClick={() => setBuyOpen(true)} className="ml-auto text-secondary hover:underline font-semibold">Buy credits</button>
            )}
          </div>
        )}

        {/* ── Metrics ── */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <MetricTile label="Leads in pipeline" value={total.toLocaleString()} icon="groups" accent="primary"
            sub="across all niches" subIcon="hub" />
          <MetricTile label="Last run" value={lastRun ? `+${lastRun.summary.addedToOrg}` : '—'} icon="bolt" accent="secondary"
            sub={lastRun ? `${lastRun.summary.found} scanned` : 'run a search'} subIcon="travel_explore" />
          <MetricTile label="Per run" value={config.resultsPerRun} icon="filter_center_focus" accent="success"
            sub="contactable, distributed" subIcon="verified" />
        </section>

        {/* ── Roster ── */}
        <section className="glass rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-white/[0.06] flex justify-between items-center bg-white/[0.015]">
            <h2 className="text-[17px] font-semibold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">table_rows</span>
              Target Roster
            </h2>
            <Pagination page={page} totalPages={totalPages} total={total} onPage={loadPage} />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="font-mono text-[11px] text-outline uppercase tracking-wider border-b border-white/[0.06]">
                  <th className="px-6 py-4 font-medium">Company</th>
                  <th className="px-6 py-4 font-medium">Niche</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium">Stage</th>
                  <th className="px-6 py-4 font-medium">Contact</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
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
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer group"
                    >
                      <td className="px-6 py-5">
                        <div className="font-semibold text-on-surface group-hover:text-primary transition-colors">{lead.companyName}</div>
                        {lead.website && (
                          <div className="text-xs text-outline font-mono mt-1 truncate max-w-[220px]">{lead.website.replace(/^https?:\/\//, '')}</div>
                        )}
                      </td>
                      <td className="px-6 py-5"><IndustryBadge industry={lead.industry} /></td>
                      <td className="px-6 py-5 text-on-surface-variant">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
                          {lead.address}
                        </div>
                      </td>
                      <td className="px-6 py-5"><StageBadge stage={lead.stage} /></td>
                      <td className="px-6 py-5">
                        <div className="flex gap-2">
                          <ContactIcon icon="mail" active={lead.hasEmail} title={lead.hasEmail ? lead.email : 'No email'} />
                          <ContactIcon icon="call" active={lead.hasPhone} title={lead.hasPhone ? lead.phone : 'No phone'} />
                          <ContactIcon icon="language" active={lead.hasWebsite} title={lead.hasWebsite ? lead.website : 'No website'} />
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedLead(lead); }}
                          className="px-4 py-2 rounded-lg glass text-sm font-semibold hover:bg-white/[0.08] transition-colors"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && leads.length > 0 && (
            <div className="px-6 py-3 border-t border-white/[0.06] flex justify-end bg-white/[0.015]">
              <Pagination page={page} totalPages={totalPages} total={total} onPage={loadPage} />
            </div>
          )}
        </section>
      </div>

      <IntelDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} onChanged={reload} />
      <BuyCreditsModal open={buyOpen} onClose={() => setBuyOpen(false)} />
    </div>
  );
}

function MetricTile({ label, value, icon, accent, sub, subIcon }) {
  const color = accent === 'secondary' ? 'text-secondary' : accent === 'success' ? 'text-success' : 'text-primary';
  return (
    <GlowCard className="rounded-2xl p-6 overflow-hidden">
      <div className="flex justify-between items-start mb-4 relative z-[2]">
        <span className="font-mono text-[11px] text-outline uppercase tracking-wider">{label}</span>
        <span className={`material-symbols-outlined ${color}`}>{icon}</span>
      </div>
      <div className="text-[40px] font-extrabold leading-none text-gradient relative z-[2]">{value}</div>
      {sub && (
        <div className="mt-2 text-sm text-outline flex items-center gap-1 relative z-[2]">
          {subIcon && <span className={`material-symbols-outlined text-[16px] ${color}`}>{subIcon}</span>}
          <span>{sub}</span>
        </div>
      )}
    </GlowCard>
  );
}
