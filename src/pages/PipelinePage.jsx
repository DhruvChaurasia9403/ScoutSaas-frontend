import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useSession } from '../context/SessionContext';
import { mapLead } from '../hooks/useLeads';
import { IndustryBadge, ContactIcon, Spinner } from '../components/ui/index';
import { Reveal } from '../components/ui/motion';
import BulkSendPanel from '../components/discovery/BulkSendPanel';
import IntelDrawer from '../components/leads/IntelDrawer';
import StarButton from '../components/leads/StarButton';

// The CRM lifecycle, left → right. Drag a card between columns to advance/rewind a lead.
const COLUMNS = [
  { key: 'NEW', label: 'New', dot: 'bg-on-surface-variant' },
  { key: 'CONTACTED', label: 'Contacted', dot: 'bg-primary' },
  { key: 'QUALIFIED', label: 'Qualified', dot: 'bg-tertiary' },
  { key: 'PROPOSAL_SENT', label: 'Proposal', dot: 'bg-secondary' },
  { key: 'WON', label: 'Won', dot: 'bg-success' },
  { key: 'LOST', label: 'Lost', dot: 'bg-error' },
];

// Stages where firing first-touch outreach makes sense (not Won/Lost).
const SENDABLE_STAGES = new Set(['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL_SENT']);

export default function PipelinePage() {
  const { activeOrg } = useSession();
  const orgId = activeOrg?.organizationId;
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [overStage, setOverStage] = useState(null);
  const bulkRef = useRef(null);

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.listLeads(orgId, { size: 100 });
      setLeads((data.items || []).map(mapLead));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => { load(); }, [load]);

  const byStage = useMemo(() => {
    const m = {};
    COLUMNS.forEach((c) => { m[c.key] = []; });
    leads.forEach((l) => { (m[l.stage] || (m[l.stage] = [])).push(l); });
    return m;
  }, [leads]);

  const patch = (id, partial) => setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...partial } : l)));

  const moveLead = useCallback(async (id, targetStage) => {
    setOverStage(null);
    setDragId(null);
    const lead = leads.find((l) => l.id === id);
    if (!lead || lead.stage === targetStage) return;
    const prevStage = lead.stage;
    setError(null);
    patch(id, { stage: targetStage }); // optimistic
    try {
      await api.changeStage(orgId, lead.orgLeadId, targetStage);
    } catch (err) {
      patch(id, { stage: prevStage }); // illegal transition / failure → revert
      setError(err.message || 'That stage move isn’t allowed from here.');
    }
  }, [leads, orgId]);

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative bg-background">
      <div className="pointer-events-none absolute -top-32 right-[-10%] w-[680px] h-[680px] rounded-full z-0"
        style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.06), transparent 70%)' }} />

      <div className="max-w-[1600px] mx-auto w-full px-4 sm:px-6 lg:px-10 pt-7 lg:pt-10 flex flex-col gap-5 z-10 relative shrink-0">
        <Reveal as="header">
          <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
            <span className="material-symbols-outlined text-primary text-[15px]">view_kanban</span>
            Pipeline
          </div>
          <h1 className="text-[28px] sm:text-[36px] font-extrabold text-on-surface tracking-[-0.02em] leading-[1.05]">
            Move leads through their <span className="text-primary">lifecycle.</span>
          </h1>
          <p className="text-[15px] text-on-surface-variant mt-2 max-w-xl leading-relaxed">
            Drag a card across columns to update its stage. Replies and proposals advance leads automatically too —
            and you can auto-send outreach to a whole column from its header.
          </p>
        </Reveal>

        {error && (
          <div className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-error/30 bg-error/10 text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* Background auto-sender — its idle CTA covers "all stages"; columns trigger a single stage via the ref. */}
        <BulkSendPanel ref={bulkRef} />
      </div>

      {/* Board */}
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-hidden z-10 relative">
        {loading ? (
          <div className="flex justify-center py-24"><Spinner size={40} /></div>
        ) : (
          <div className="h-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-5 flex gap-4 items-stretch">
            {COLUMNS.map((col) => {
              const items = byStage[col.key] || [];
              const isOver = overStage === col.key;
              return (
                <div
                  key={col.key}
                  onDragOver={(e) => { e.preventDefault(); if (overStage !== col.key) setOverStage(col.key); }}
                  onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOverStage((s) => (s === col.key ? null : s)); }}
                  onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain') || dragId; if (id) moveLead(id, col.key); }}
                  className={`flex flex-col w-[280px] shrink-0 rounded-2xl border transition-colors ${
                    isOver ? 'border-primary bg-[rgba(99,102,241,0.06)]' : 'border-outline-variant bg-surface-container-low'
                  }`}
                >
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-outline-variant shrink-0">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <span className="text-[13px] font-bold text-on-surface">{col.label}</span>
                    <div className="ml-auto flex items-center gap-1.5">
                      {SENDABLE_STAGES.has(col.key) && items.length > 0 && (
                        <button
                          onClick={() => bulkRef.current?.open(col.key)}
                          title={`Auto-send outreach to ${col.label}`}
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full text-on-surface-variant hover:text-primary hover:bg-[rgba(99,102,241,0.1)] transition-all"
                        >
                          <span className="material-symbols-outlined text-[16px]">bolt</span>
                        </button>
                      )}
                      <span className="text-[11px] font-mono text-on-surface-variant bg-surface-container-high rounded-full px-2 py-0.5">{items.length}</span>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3 min-h-0">
                    {items.length === 0 ? (
                      <div className="flex-1 flex items-center justify-center text-center text-[12px] text-outline py-8 border border-dashed border-outline-variant rounded-xl">
                        {isOver ? 'Drop here' : 'No leads'}
                      </div>
                    ) : (
                      items.map((lead) => (
                        <article
                          key={lead.id}
                          draggable
                          onDragStart={(e) => { e.dataTransfer.setData('text/plain', lead.id); e.dataTransfer.effectAllowed = 'move'; setDragId(lead.id); }}
                          onDragEnd={() => { setDragId(null); setOverStage(null); }}
                          onClick={() => setSelectedLead(lead)}
                          className={`group cursor-pointer rounded-xl border border-outline-variant bg-surface p-3.5 transition-all hover:border-[rgba(99,102,241,0.4)] hover:shadow-[0_14px_30px_-22px_rgba(20,20,20,0.5)] ${
                            dragId === lead.id ? 'opacity-40' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-on-surface truncate group-hover:text-primary transition-colors">{lead.companyName}</div>
                              <div className="text-[11px] text-outline truncate mt-0.5">{lead.city || lead.address}</div>
                            </div>
                            <StarButton
                              orgLeadId={lead.orgLeadId}
                              saved={lead.saved}
                              size={16}
                              onToggled={(next) => patch(lead.id, { saved: next })}
                              className="-mr-1 -mt-1 shrink-0"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-3">
                            <IndustryBadge industry={lead.industry} />
                            <div className="flex gap-1">
                              <ContactIcon icon="mail" active={lead.hasEmail} title={lead.hasEmail ? lead.email : 'No email'} />
                              <ContactIcon icon="language" active={lead.hasWebsite} title={lead.hasWebsite ? lead.website : 'No website'} />
                            </div>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <IntelDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} onChanged={load} />
    </div>
  );
}
