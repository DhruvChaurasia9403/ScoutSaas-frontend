import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useSession } from '../context/SessionContext';
import { mapLead } from '../hooks/useLeads';
import { IndustryBadge, ContactIcon, StageBadge, EmptyState, Spinner } from '../components/ui/index';
import { Reveal } from '../components/ui/motion';
import IntelDrawer from '../components/leads/IntelDrawer';
import StarButton from '../components/leads/StarButton';
import { exportLeadsToPdf } from '../lib/exportLeads';

/**
 * The Saved bucket (wishlist): leads the user starred from the roster, kept here so
 * good prospects aren't lost between searches. Unstarring removes a card immediately.
 */
export default function SavedLeadsPage() {
  const { activeOrg } = useSession();
  const orgId = activeOrg?.organizationId;
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLead, setSelectedLead] = useState(null);

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.listSavedLeads(orgId, { size: 100 });
      setLeads((data.items || []).map(mapLead));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => { load(); }, [load]);

  function handleToggled(id, next) {
    if (!next) setLeads((prev) => prev.filter((l) => l.id !== id)); // unstarred → leave the bucket
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative bg-background">
      <div className="pointer-events-none absolute -top-32 right-[-10%] w-[680px] h-[680px] rounded-full z-0"
        style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.06), transparent 70%)' }} />

      <div className="max-w-[1320px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-7 lg:py-10 flex flex-col gap-7 z-10 relative">
        <Reveal as="header" className="flex items-end justify-between gap-5 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant text-[11px] font-semibold text-on-surface-variant">
              <span className="material-symbols-outlined text-secondary text-[15px] icon-filled">bookmark</span>
              Saved bucket
            </div>
            <h1 className="text-[28px] sm:text-[36px] font-extrabold text-on-surface tracking-[-0.02em] leading-[1.05]">
              Your <span className="text-secondary">shortlist.</span>
            </h1>
            <p className="text-[15px] text-on-surface-variant mt-2 max-w-xl leading-relaxed">
              Leads you starred from the roster — kept here so the good ones don't get lost between searches.
              {leads.length > 0 && <span className="text-on-surface font-semibold"> {leads.length} saved.</span>}
            </p>
          </div>
          {leads.length > 0 && (
            <button
              onClick={() => exportLeadsToPdf(leads, { title: 'Saved businesses', subtitle: 'Saved shortlist' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[12px] font-semibold uppercase tracking-widest border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-primary transition-all shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
              Export PDF
            </button>
          )}
        </Reveal>

        {error && (
          <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl border border-error/30 bg-error/10 text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-24"><Spinner size={40} /></div>
        ) : leads.length === 0 ? (
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low">
            <EmptyState icon="bookmark_border" title="Nothing saved yet">
              Open the Lead Engine, then tap the bookmark on any lead to drop it into your bucket.
            </EmptyState>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {leads.map((lead, i) => (
              <Reveal key={lead.id} delay={Math.min(i, 8) * 40}>
                <div
                  onClick={() => setSelectedLead(lead)}
                  className="group cursor-pointer rounded-2xl border border-outline-variant bg-surface-container-low p-5 hover:border-[rgba(99,102,241,0.4)] hover:-translate-y-0.5 transition-all duration-200 shadow-[0_20px_50px_-44px_rgba(20,20,20,0.4)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-on-surface truncate group-hover:text-primary transition-colors">{lead.companyName}</div>
                      {lead.website && (
                        <div className="text-[11px] text-outline font-mono mt-0.5 truncate">{lead.website.replace(/^https?:\/\//, '')}</div>
                      )}
                    </div>
                    <StarButton
                      orgLeadId={lead.orgLeadId}
                      saved={lead.saved}
                      onToggled={(next) => handleToggled(lead.id, next)}
                      className="-mr-1.5 -mt-1.5 shrink-0"
                    />
                  </div>

                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <IndustryBadge industry={lead.industry} />
                    <StageBadge stage={lead.stage} />
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 text-[13px] text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px] text-outline">location_on</span>
                    <span className="truncate">{lead.address}</span>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <div className="flex gap-1.5">
                      <ContactIcon icon="mail" active={lead.hasEmail} title={lead.hasEmail ? lead.email : 'No email'} />
                      <ContactIcon icon="call" active={lead.hasPhone} title={lead.hasPhone ? lead.phone : 'No phone'} />
                      <ContactIcon icon="language" active={lead.hasWebsite} title={lead.hasWebsite ? lead.website : 'No website'} />
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-on-surface-variant group-hover:text-primary transition-colors">
                      Inspect <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>

      <IntelDrawer lead={selectedLead} onClose={() => setSelectedLead(null)} onChanged={load} />
    </div>
  );
}
