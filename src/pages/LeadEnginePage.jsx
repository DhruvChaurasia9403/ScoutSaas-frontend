import { useState } from 'react';
import { useLeads } from '../hooks/useLeads';
import { MetricCard, IndustryBadge, ContactIcon, SkeletonRow, StageBadge } from '../components/ui/index';
import IntelDrawer from '../components/leads/IntelDrawer';

export default function LeadEnginePage() {
  const [city, setCity] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);
  const { leads, loading, error, usingMock, lastCity, runExtraction, reload, totalLeads, actionableContacts, aiEvaluated } = useLeads();

  function handleExtraction() {
    runExtraction(city.trim());
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleExtraction();
  }

  const SKELETON_COUNT = 5;

  return (
    <div className="flex-1 flex flex-col h-screen overflow-y-auto relative grid-bg">
      {/* Background glow */}
      <div className="fixed top-[-20%] left-[20%] w-[800px] h-[800px] bg-primary rounded-full blur-[150px] opacity-[0.07] pointer-events-none z-0 animate-glow-drift" />

      <div className="max-w-[1440px] mx-auto w-full px-10 py-8 flex flex-col gap-8 z-10 relative">

        {/* ── Search Header ── */}
        <header className="flex items-center gap-6 w-full">
          <div className="flex-1 glass-panel rounded-full flex items-center px-6 py-4 transition-all focus-within:border-primary focus-within:shadow-[0_0_20px_rgba(192,193,255,0.1)]">
            <span className="material-symbols-outlined text-outline mr-3">search</span>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Target European City… (e.g., Luxembourg, Amsterdam)"
              className="bg-transparent border-none outline-none text-on-surface placeholder:text-outline w-full text-[15px] focus:ring-0"
            />
            <span className="material-symbols-outlined text-outline cursor-pointer hover:text-on-surface transition-colors">tune</span>
          </div>
          <button
            onClick={handleExtraction}
            disabled={loading}
            className="bg-inverse-primary hover:bg-primary-container text-white px-8 py-4 rounded-full text-[11px] font-semibold uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(73,75,214,0.4)] hover:shadow-[0_0_30px_rgba(128,131,255,0.6)] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                Extracting…
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">memory</span>
                Run Extraction
              </>
            )}
          </button>
        </header>

        {/* ── Mock data notice ── */}
        {usingMock && (
          <div className="flex items-center gap-3 px-5 py-3 glass-panel rounded-xl border border-[rgba(233,195,73,0.2)] text-secondary text-sm">
            <span className="material-symbols-outlined text-[18px]">wifi_off</span>
            <span>
              API offline — showing demo data for <strong>{lastCity || 'demo'}</strong>. Results will populate from{' '}
              <code className="font-mono text-xs bg-[rgba(255,255,255,0.05)] px-1.5 py-0.5 rounded">localhost:8080</code> when the server is running.
            </span>
          </div>
        )}

        {/* ── Error notice ── */}
        {error && (
          <div className="flex items-center gap-3 px-5 py-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* ── Metrics ── */}
        <section className="grid grid-cols-3 gap-6">
          <MetricCard
            label="Total Leads Discovered"
            value={totalLeads.toLocaleString()}
            icon="groups"
            accentColor="primary"
            sub="+14% vs last extraction"
            subIcon="trending_up"
          />
          <MetricCard
            label="Actionable Contact Points"
            value={actionableContacts.toLocaleString()}
            icon="contact_mail"
            accentColor="secondary"
            sub={`${totalLeads > 0 ? Math.round((actionableContacts / totalLeads) * 100) : 0}% validity rate`}
            subIcon="check_circle"
          />
          <MetricCard
            label="AI-Evaluated Accounts"
            value={aiEvaluated.toLocaleString()}
            icon="smart_toy"
            accentColor="primary"
            sub="High conversion probability"
            subIcon="auto_awesome"
          />
        </section>

        {/* ── Data Table ── */}
        <section className="glass-panel rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-[rgba(255,255,255,0.05)] flex justify-between items-center bg-[rgba(255,255,255,0.02)]">
            <h2 className="text-[18px] font-semibold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">table_rows</span>
              Target Roster
              {lastCity && (
                <span className="ml-2 font-mono text-[11px] text-outline uppercase tracking-wider">— {lastCity}</span>
              )}
            </h2>
            <div className="flex gap-2">
              <button className="w-8 h-8 rounded glass-panel flex items-center justify-center hover:bg-[rgba(255,255,255,0.1)] transition-colors">
                <span className="material-symbols-outlined text-[20px] text-outline">filter_list</span>
              </button>
              <button className="w-8 h-8 rounded glass-panel flex items-center justify-center hover:bg-[rgba(255,255,255,0.1)] transition-colors">
                <span className="material-symbols-outlined text-[20px] text-outline">download</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="font-mono text-[11px] text-outline uppercase tracking-wider border-b border-[rgba(255,255,255,0.05)]">
                  <th className="px-6 py-4 font-medium">Company Name</th>
                  <th className="px-6 py-4 font-medium">Industry</th>
                  <th className="px-6 py-4 font-medium">Location</th>
                  <th className="px-6 py-4 font-medium">Stage</th>
                  <th className="px-6 py-4 font-medium">Contact Status</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(255,255,255,0.03)]">
                {loading
                  ? Array.from({ length: SKELETON_COUNT }).map((_, i) => <SkeletonRow key={i} />)
                  : leads.length === 0
                  ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center">
                        <div className="flex flex-col items-center gap-3 text-outline">
                          <span className="material-symbols-outlined text-[48px] opacity-30">travel_explore</span>
                          <p className="text-sm">Enter a city and click <strong className="text-on-surface-variant">Run Extraction</strong> to discover leads.</p>
                        </div>
                      </td>
                    </tr>
                  )
                  : leads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className="hover:bg-[rgba(255,255,255,0.03)] transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-5">
                        <div className="font-semibold text-on-surface">{lead.companyName}</div>
                        {lead.arr && (
                          <div className="text-sm text-outline font-mono mt-1">ARR: {lead.arr}</div>
                        )}
                      </td>
                      <td className="px-6 py-5">
                        <IndustryBadge industry={lead.industry} />
                      </td>
                      <td className="px-6 py-5 text-on-surface-variant">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
                          {lead.address}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <StageBadge stage={lead.stage} />
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex gap-2">
                          <ContactIcon icon="mail" active={lead.hasEmail} title={lead.hasEmail ? `Email: ${lead.email}` : 'No email'} />
                          <ContactIcon icon="call" active={lead.hasPhone} title={lead.hasPhone ? `Phone: ${lead.phone}` : 'No phone'} />
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedLead(lead); }}
                          className="px-4 py-2 rounded glass-panel text-sm font-semibold hover:bg-[rgba(255,255,255,0.1)] transition-colors"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* ── AI Intel Drawer ── */}
      <IntelDrawer
        lead={selectedLead}
        onClose={() => setSelectedLead(null)}
        onChanged={reload}
      />
    </div>
  );
}
