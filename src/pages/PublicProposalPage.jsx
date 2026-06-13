import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';

function formatPrice(amountMinor, currency) {
  if (!amountMinor) return null;
  const major = amountMinor / 100;
  if (currency === 'INR') return `₹${major.toLocaleString('en-IN')}`;
  return `${major.toLocaleString()} ${currency}`;
}

const STATUS_STYLE = {
  SENT: { label: 'Sent', color: 'text-primary' },
  ACCEPTED: { label: 'Accepted', color: 'text-[#49de80]' },
  DECLINED: { label: 'Declined', color: 'text-error' },
  DRAFT: { label: 'Draft', color: 'text-outline' },
};

function Section({ icon, title, children }) {
  return (
    <section className="mb-8">
      <div className="flex items-center gap-2 mb-3">
        <span className="material-symbols-outlined text-primary text-[20px]">{icon}</span>
        <h2 className="font-mono text-[12px] text-primary uppercase tracking-widest">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export default function PublicProposalPage() {
  const { token } = useParams();
  const [proposal, setProposal] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    let active = true;
    api.getPublicProposal(token)
      .then((p) => { if (active) { setProposal(p); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [token]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-outline">
        <span className="material-symbols-outlined text-[40px] animate-spin text-primary">progress_activity</span>
      </div>
    );
  }

  if (status === 'error' || !proposal) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-outline px-6">
        <div className="text-center">
          <span className="material-symbols-outlined text-[48px] opacity-30 block mb-4">link_off</span>
          <p className="text-lg font-semibold text-on-surface-variant">Proposal not found</p>
          <p className="text-sm mt-1">This link may be invalid or no longer active.</p>
        </div>
      </div>
    );
  }

  const content = proposal.content || {};
  const price = formatPrice(proposal.priceMinor, proposal.currency);
  const statusStyle = STATUS_STYLE[proposal.status] || STATUS_STYLE.SENT;

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <div className="max-w-3xl mx-auto px-6 py-14">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[11px] text-primary uppercase tracking-widest">Proposal</span>
          <span className={`font-mono text-[11px] uppercase tracking-widest ${statusStyle.color}`}>{statusStyle.label}</span>
        </div>
        <h1 className="text-[32px] font-bold leading-tight mb-8">{proposal.title}</h1>

        {content.summary && (
          <p className="text-on-surface-variant text-[15px] leading-relaxed mb-10 border-l-2 border-l-primary pl-4">
            {content.summary}
          </p>
        )}

        {content.problems?.length > 0 && (
          <Section icon="warning" title="What we found">
            <ul className="space-y-2">
              {content.problems.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-on-surface-variant text-sm">
                  <span className="material-symbols-outlined text-[18px] text-secondary mt-0.5">chevron_right</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {content.scope?.length > 0 && (
          <Section icon="build" title="Proposed work">
            <div className="space-y-4">
              {content.scope.map((item, i) => (
                <div key={i} className="glass-panel rounded-xl p-5">
                  <div className="font-semibold text-on-surface mb-1">{item.title}</div>
                  <div className="text-sm text-outline">{item.detail}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {content.deliverables?.length > 0 && (
          <Section icon="inventory_2" title="Deliverables">
            <ul className="grid sm:grid-cols-2 gap-2">
              {content.deliverables.map((d, i) => (
                <li key={i} className="flex items-start gap-2 text-on-surface-variant text-sm">
                  <span className="material-symbols-outlined text-[18px] text-[#49de80] mt-0.5">check_circle</span>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {content.timeline && (
          <Section icon="schedule" title="Timeline">
            <p className="text-on-surface-variant text-sm leading-relaxed">{content.timeline}</p>
          </Section>
        )}

        {/* Investment */}
        <div className="glass-panel-elevated rounded-2xl p-6 mt-10 flex items-center justify-between">
          <span className="font-mono text-[11px] text-outline uppercase tracking-widest">Investment</span>
          <span className="text-[24px] font-bold text-gradient">{price || 'Contact for pricing'}</span>
        </div>

        <p className="text-center text-[11px] text-outline mt-10">
          Sent via <span className="text-primary">ScoutSaaS</span>
        </p>
      </div>
    </div>
  );
}
