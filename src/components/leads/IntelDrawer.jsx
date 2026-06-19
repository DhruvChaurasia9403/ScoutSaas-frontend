import { useState, useEffect } from 'react';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';
import { StageBadge } from '../ui/index';
import { nicheMeta } from '../../lib/niche';
import StarButton from './StarButton';

function HealthScoreRing({ score }) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 75 ? '#c0c1ff' : score >= 50 ? '#e9c349' : '#ffb4ab';

  return (
    <div className="relative w-32 h-32 flex items-center justify-center">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(20,20,20,0.08)" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={radius} fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16,1,0.3,1)' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-[32px] font-bold text-on-surface leading-none">{score}</span>
        <span className="text-xs text-primary mt-1">/100</span>
      </div>
    </div>
  );
}

const GAP_ICONS = { error: 'warning', warning: 'info', info: 'info' };
const GAP_COLORS = { error: 'text-error', warning: 'text-secondary', info: 'text-primary' };
const CHANNELS = [
  { key: 'EMAIL', label: 'Email', icon: 'mail' },
  { key: 'LINKEDIN', label: 'LinkedIn', icon: 'group' },
  { key: 'WHATSAPP', label: 'WhatsApp', icon: 'chat' },
];
const STAGE_TRANSITIONS = {
  NEW: ['CONTACTED', 'LOST'],
  CONTACTED: ['QUALIFIED', 'LOST'],
  QUALIFIED: ['PROPOSAL_SENT', 'LOST'],
  PROPOSAL_SENT: ['WON', 'LOST'],
  WON: [],
  LOST: ['NEW'],
};
const STAGE_SHORT = {
  NEW: 'New', CONTACTED: 'Contacted', QUALIFIED: 'Qualified',
  PROPOSAL_SENT: 'Proposal', WON: 'Won', LOST: 'Lost',
};
const FOLLOWUP_DAYS = [3, 7, 14];
const STEP_STATUS_STYLE = {
  PENDING: { label: 'Scheduled', icon: 'schedule', color: 'text-outline' },
  SENT: { label: 'Sent', icon: 'check_circle', color: 'text-[#49de80]' },
  SKIPPED: { label: 'Skipped', icon: 'block', color: 'text-secondary' },
  CANCELLED: { label: 'Cancelled', icon: 'cancel', color: 'text-outline' },
};
const SEQ_STATUS_STYLE = {
  ACTIVE: { label: 'Active', color: 'text-primary' },
  DONE: { label: 'Completed', color: 'text-[#49de80]' },
  CANCELLED: { label: 'Cancelled', color: 'text-outline' },
};
const PROPOSAL_STATUS_STYLE = {
  DRAFT: { label: 'Draft', color: 'text-outline' },
  SENT: { label: 'Sent', color: 'text-primary' },
  ACCEPTED: { label: 'Accepted', color: 'text-[#49de80]' },
  DECLINED: { label: 'Declined', color: 'text-error' },
};

function mapSeverity(severity) {
  if (severity === 'high') return 'error';
  if (severity === 'medium') return 'warning';
  return 'info';
}

function groupLatestByChannel(list) {
  const map = {};
  for (const draft of list || []) {
    if (!map[draft.channel]) map[draft.channel] = draft; // list is newest-first
  }
  return map;
}

// ── Contact-channel helpers (handle the no-email / phone-only / no-website edge cases) ──
const phoneDigits = (phone) => (phone || '').replace(/[^\d]/g, '');
function waLink(phone, text) {
  const d = phoneDigits(phone);
  if (!d) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
// SMS fallback for phone leads that aren't on WhatsApp (and where an international call is dear).
// Opens the user's SMS app pre-filled with the drafted message. `?&body=` works on both iOS + Android.
function smsLink(phone, text) {
  const num = (phone || '').replace(/[^\d+]/g, '');
  if (!num) return null;
  return `sms:${num}${text ? `?&body=${encodeURIComponent(text)}` : ''}`;
}
function websiteHref(url) {
  if (!url) return null;
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export default function IntelDrawer({ lead, onClose, onChanged }) {
  const { activeOrg, refreshCredits, gmail, connectGmail } = useSession();
  const orgId = activeOrg?.organizationId;

  const [visible, setVisible] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState(null);

  const [stage, setStage] = useState('NEW');
  const [changingStage, setChangingStage] = useState(false);
  const [stageError, setStageError] = useState(null);
  const [saved, setSaved] = useState(false);

  const [channel, setChannel] = useState('EMAIL');
  const [draftsByChannel, setDraftsByChannel] = useState({});
  const [subjectDraft, setSubjectDraft] = useState('');
  const [bodyDraft, setBodyDraft] = useState('');
  const [generatingOutreach, setGeneratingOutreach] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [sending, setSending] = useState(false);
  const [outreachError, setOutreachError] = useState(null);

  const [notes, setNotes] = useState([]);
  const [noteBody, setNoteBody] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const [followup, setFollowup] = useState(null);
  const [followupBusy, setFollowupBusy] = useState(false);
  const [followupError, setFollowupError] = useState(null);

  const [contact, setContact] = useState(null);

  const [proposal, setProposal] = useState(null);
  const [proposalBusy, setProposalBusy] = useState(false);
  const [proposalError, setProposalError] = useState(null);
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalPrice, setProposalPrice] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    if (lead) {
      requestAnimationFrame(() => setVisible(true));
      setAnalysis(null);
      setAnalyzeError(null);
      setStage(lead.stage || 'NEW');
      setStageError(null);
      setSaved(Boolean(lead.saved));
      // Default to a channel the lead is actually reachable on: email if present, else WhatsApp when a phone exists.
      setChannel(lead.email ? 'EMAIL' : (lead.phone ? 'WHATSAPP' : 'EMAIL'));
      setDraftsByChannel({});
      setOutreachError(null);
      setNotes([]);
      setNoteBody('');
      setFollowup(null);
      setFollowupError(null);
      setContact(null);
      setProposal(null);
      setProposalError(null);
      if (orgId && lead.orgLeadId) {
        api.getAnalysis(orgId, lead.orgLeadId).then(setAnalysis).catch(() => setAnalysis(null));
        api.listOutreach(orgId, lead.orgLeadId)
          .then((list) => setDraftsByChannel(groupLatestByChannel(list)))
          .catch(() => setDraftsByChannel({}));
        api.listNotes(orgId, lead.orgLeadId).then(setNotes).catch(() => setNotes([]));
        api.getFollowups(orgId, lead.orgLeadId).then(setFollowup).catch(() => setFollowup(null));
        api.getContactStatus(orgId, lead.orgLeadId).then(setContact).catch(() => setContact(null));
        api.listProposals(orgId, lead.orgLeadId)
          .then((list) => setProposal(list?.[0] || null))
          .catch(() => setProposal(null));
      }
    } else {
      setVisible(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead]);

  useEffect(() => {
    const draft = draftsByChannel[channel];
    setSubjectDraft(draft?.subject || '');
    setBodyDraft(draft?.body || '');
  }, [channel, draftsByChannel]);

  useEffect(() => {
    setProposalTitle(proposal?.title || '');
    setProposalPrice(proposal?.priceMinor ? String(proposal.priceMinor / 100) : '');
    setShareCopied(false);
  }, [proposal]);

  function handleClose() {
    setVisible(false);
    setTimeout(onClose, 400);
  }

  async function handleStageChange(next) {
    if (!orgId || !lead?.orgLeadId) return;
    setChangingStage(true);
    setStageError(null);
    try {
      const updated = await api.changeStage(orgId, lead.orgLeadId, next);
      setStage(updated.stage);
      onChanged?.();
    } catch (e) {
      setStageError(e.message);
    } finally {
      setChangingStage(false);
    }
  }

  async function handleAnalyze() {
    if (!orgId || !lead?.orgLeadId) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    try {
      const result = await api.analyzeLead(orgId, lead.orgLeadId);
      setAnalysis(result);
      refreshCredits();
    } catch (e) {
      setAnalyzeError(e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleGenerate() {
    if (!orgId || !lead?.orgLeadId) return;
    setGeneratingOutreach(true);
    setOutreachError(null);
    try {
      const draft = await api.generateOutreach(orgId, lead.orgLeadId, channel);
      setDraftsByChannel((prev) => ({ ...prev, [channel]: draft }));
      refreshCredits();
    } catch (e) {
      setOutreachError(e.message);
    } finally {
      setGeneratingOutreach(false);
    }
  }

  async function handleSaveDraft() {
    const current = draftsByChannel[channel];
    if (!current || !orgId || !lead?.orgLeadId) return;
    setSavingDraft(true);
    setOutreachError(null);
    try {
      const updated = await api.updateOutreach(orgId, lead.orgLeadId, current.id, {
        subject: subjectDraft,
        body: bodyDraft,
      });
      setDraftsByChannel((prev) => ({ ...prev, [channel]: updated }));
    } catch (e) {
      setOutreachError(e.message);
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleSend() {
    const current = draftsByChannel[channel];
    if (!current || !orgId || !lead?.orgLeadId) return;
    setSending(true);
    setOutreachError(null);
    try {
      const updated = await api.sendOutreach(orgId, lead.orgLeadId, current.id);
      setDraftsByChannel((prev) => ({ ...prev, [channel]: updated }));
    } catch (e) {
      setOutreachError(e.message);
    } finally {
      setSending(false);
    }
  }

  async function handleStartFollowups() {
    if (!orgId || !lead?.orgLeadId) return;
    setFollowupBusy(true);
    setFollowupError(null);
    try {
      const seq = await api.startFollowups(orgId, lead.orgLeadId);
      setFollowup(seq);
    } catch (e) {
      setFollowupError(e.message);
    } finally {
      setFollowupBusy(false);
    }
  }

  async function handleCancelFollowups() {
    if (!orgId || !lead?.orgLeadId) return;
    setFollowupBusy(true);
    setFollowupError(null);
    try {
      await api.cancelFollowups(orgId, lead.orgLeadId);
      const seq = await api.getFollowups(orgId, lead.orgLeadId);
      setFollowup(seq);
    } catch (e) {
      setFollowupError(e.message);
    } finally {
      setFollowupBusy(false);
    }
  }

  async function handleGenerateProposal() {
    if (!orgId || !lead?.orgLeadId) return;
    setProposalBusy(true);
    setProposalError(null);
    try {
      const p = await api.generateProposal(orgId, lead.orgLeadId);
      setProposal(p);
      refreshCredits();
    } catch (e) {
      setProposalError(e.message);
    } finally {
      setProposalBusy(false);
    }
  }

  async function handleSaveProposal() {
    if (!orgId || !proposal) return;
    setProposalBusy(true);
    setProposalError(null);
    try {
      const priceMinor = Math.round((parseFloat(proposalPrice) || 0) * 100);
      const updated = await api.updateProposal(orgId, proposal.id, {
        title: proposalTitle || proposal.title,
        content: proposal.content,
        priceMinor,
        currency: proposal.currency || 'INR',
      });
      setProposal(updated);
    } catch (e) {
      setProposalError(e.message);
    } finally {
      setProposalBusy(false);
    }
  }

  async function handleShareProposal() {
    if (!orgId || !proposal) return;
    setProposalBusy(true);
    setProposalError(null);
    try {
      const updated = await api.shareProposal(orgId, proposal.id);
      setProposal(updated);
      try {
        await navigator.clipboard.writeText(`${window.location.origin}/p/${updated.shareToken}`);
        setShareCopied(true);
      } catch {
        /* clipboard blocked; link is still shown below */
      }
    } catch (e) {
      setProposalError(e.message);
    } finally {
      setProposalBusy(false);
    }
  }

  async function handleProposalStatus(status) {
    if (!orgId || !proposal) return;
    setProposalBusy(true);
    setProposalError(null);
    try {
      const updated = await api.setProposalStatus(orgId, proposal.id, status);
      setProposal(updated);
    } catch (e) {
      setProposalError(e.message);
    } finally {
      setProposalBusy(false);
    }
  }

  async function handleAddNote() {
    if (!orgId || !lead?.orgLeadId || !noteBody.trim()) return;
    setAddingNote(true);
    try {
      const note = await api.addNote(orgId, lead.orgLeadId, noteBody.trim());
      setNotes((prev) => [note, ...prev]);
      setNoteBody('');
    } catch (e) {
      setStageError(e.message);
    } finally {
      setAddingNote(false);
    }
  }

  if (!lead && !visible) return null;

  const hasAnalysis = Boolean(analysis);
  const currentDraft = draftsByChannel[channel];
  const allowedStages = STAGE_TRANSITIONS[stage] || [];
  const contactBlocked = Boolean(contact?.blocked);

  return (
    <>
      <div
        onClick={handleClose}
        className={`fixed inset-0 bg-black/70 backdrop-blur-[2px] z-[60] transition-opacity duration-300 ${
          visible && lead ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        className={`fixed top-0 right-0 h-screen w-[600px] glass-panel-elevated z-[70] flex flex-col shadow-[-20px_0_40px_rgba(20,20,20,0.15)] border-l border-outline-variant bg-surface-container-low transition-transform duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible && lead ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {lead && (
          <>
            {/* Header */}
            <div className="px-8 py-6 border-b border-outline-variant flex justify-between items-center relative overflow-hidden shrink-0">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary blur-[80px] opacity-10 rounded-full pointer-events-none" />
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="material-symbols-outlined text-primary text-[20px]">auto_awesome</span>
                  <span className="font-mono text-[11px] text-primary uppercase tracking-widest">AI Intel Audit</span>
                </div>
                <h2 className="text-[22px] font-bold text-on-surface">{lead.companyName}</h2>
                <p className="text-sm text-outline mt-0.5">
                  {nicheMeta(lead.industry).label}{lead.city ? ` · ${lead.city}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 relative">
                <StarButton
                  orgLeadId={lead.orgLeadId}
                  saved={saved}
                  size={22}
                  onToggled={(next) => { setSaved(next); onChanged?.(); }}
                  className="w-10 h-10 glass-panel hover:bg-surface-container-highest"
                />
                <button
                  onClick={handleClose}
                  className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-surface-container-highest transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-6">
              {/* Pipeline stage */}
              <div className="glass-panel rounded-xl px-5 py-4 flex items-center gap-3 flex-wrap">
                <span className="font-mono text-[11px] text-outline uppercase tracking-wider">Stage</span>
                <StageBadge stage={stage} />
                {allowedStages.length > 0 && (
                  <div className="flex gap-2 ml-auto">
                    {allowedStages.map((next) => (
                      <button
                        key={next}
                        onClick={() => handleStageChange(next)}
                        disabled={changingStage}
                        className="px-3 py-1.5 rounded-full glass-panel text-[11px] font-semibold hover:bg-surface-container-highest transition-colors disabled:opacity-50 flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                        {STAGE_SHORT[next]}
                      </button>
                    ))}
                  </div>
                )}
                {stageError && <span className="text-error text-xs w-full">{stageError}</span>}
              </div>

              {/* Contact channels — what we can actually reach this lead on */}
              <div className="glass-panel rounded-xl px-5 py-3 flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] text-outline uppercase tracking-wider mr-1">Reach</span>
                {lead.hasWebsite ? (
                  <a
                    href={websiteHref(lead.website)} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-panel text-[12px] text-primary hover:bg-surface-container-highest transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]">language</span>
                    {lead.website.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                    <span className="material-symbols-outlined text-[12px]">open_in_new</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] text-secondary border border-[rgba(233,195,73,0.25)]">
                    <span className="material-symbols-outlined text-[15px]">public_off</span>
                    No website
                  </span>
                )}
                {lead.hasPhone && (
                  <>
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-panel text-[12px] text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-colors"
                    >
                      <span className="material-symbols-outlined text-[15px]">call</span>
                      {lead.phone}
                    </a>
                    <a
                      href={waLink(lead.phone, bodyDraft || undefined)} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] text-[#25D366] border border-[rgba(37,211,102,0.3)] hover:bg-[rgba(37,211,102,0.1)] transition-colors"
                      title={bodyDraft ? 'Opens WhatsApp with your drafted message' : 'Opens a WhatsApp chat with this lead'}
                    >
                      <span className="material-symbols-outlined text-[15px]">chat</span>
                      WhatsApp
                    </a>
                    <a
                      href={smsLink(lead.phone, bodyDraft || undefined)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] text-on-surface-variant hover:text-on-surface border border-outline-variant hover:bg-surface-container-highest transition-colors"
                      title={bodyDraft ? 'Text the drafted message (for numbers not on WhatsApp)' : 'Text this lead (no WhatsApp needed)'}
                    >
                      <span className="material-symbols-outlined text-[15px]">sms</span>
                      SMS
                    </a>
                  </>
                )}
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] ${lead.hasEmail ? 'text-on-surface-variant' : 'text-outline line-through opacity-60'}`}>
                  <span className="material-symbols-outlined text-[15px]">mail</span>
                  {lead.hasEmail ? lead.email : 'No email'}
                </span>
              </div>

              {/* No-website opportunity insight (no AI needed — the absence IS the pitch) */}
              {!lead.hasWebsite && (
                <div className="glass-panel rounded-xl p-5 border-l-2 border-l-secondary">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-secondary text-[20px]">rocket_launch</span>
                    <span className="font-mono text-[11px] text-secondary uppercase tracking-wider">Prime opportunity — no web presence</span>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {lead.companyName} has no website on record — for a developer this is the strongest pitch of all. They're invisible to anyone searching online and losing customers to competitors who rank. Lead with <span className="text-on-surface">"I can get you a fast, mobile-first site and Google visibility in days."</span>{lead.hasPhone ? ' Reach out on WhatsApp or call — they’re not reading a website inbox.' : ''}
                  </p>
                </div>
              )}

              {/* Assess action — audits the site when there is one, otherwise an AI opportunity
                  assessment for the no-website lead (what they're missing + how a dev helps them grow) */}
              <div className="flex items-center justify-end gap-4">
                <button
                  onClick={handleAnalyze}
                  disabled={analyzing}
                  className="bg-primary-container hover:bg-primary text-white px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(73,75,214,0.3)] flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  <span className={`material-symbols-outlined text-[16px] ${analyzing ? 'animate-spin' : ''}`}>
                    {analyzing ? 'progress_activity' : 'auto_awesome'}
                  </span>
                  {analyzing
                    ? (lead.hasWebsite ? 'Analyzing…' : 'Assessing…')
                    : analysis
                      ? (lead.hasWebsite ? 'Re-analyze (1 credit)' : 'Re-assess (1 credit)')
                      : (lead.hasWebsite ? 'Analyze (1 credit)' : 'Assess opportunity (1 credit)')}
                </button>
              </div>

              {analyzeError && (
                <div className="flex items-center gap-3 px-4 py-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  <span>{analyzeError}</span>
                </div>
              )}

              {/* Row 1: Health Score + Gaps */}
              <div className="grid grid-cols-2 gap-6">
                <div className="glass-panel rounded-xl p-6 flex flex-col items-center justify-center">
                  <span className="font-mono text-[11px] text-outline uppercase tracking-wider w-full text-left mb-4">
                    Digital Health Score
                  </span>
                  {analysis ? (
                    <>
                      <HealthScoreRing score={analysis.healthScore} />
                      <div className="mt-3 font-mono text-[11px] text-outline uppercase tracking-wider">
                        Opportunity <span className="text-secondary">{analysis.opportunityScore}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-outline text-sm py-8">Not analyzed yet</div>
                  )}
                </div>

                <div className="glass-panel rounded-xl p-6">
                  <span className="font-mono text-[11px] text-outline uppercase tracking-wider block mb-4">
                    Identified Gaps
                  </span>
                  {analysis?.gaps?.length > 0 ? (
                    <ul className="space-y-3">
                      {analysis.gaps.map((gap, i) => {
                        const sev = mapSeverity(gap.severity);
                        return (
                          <li key={i} className="flex items-start gap-2">
                            <span className={`material-symbols-outlined text-[18px] mt-0.5 ${GAP_COLORS[sev]}`}>
                              {GAP_ICONS[sev]}
                            </span>
                            <span className="text-sm text-on-surface-variant">{gap.text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-outline">{analysis ? 'No gaps identified.' : 'Run an analysis to surface gaps.'}</p>
                  )}
                </div>
              </div>

              {/* Sub-scores */}
              {analysis && (
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: 'Website', value: analysis.websiteScore },
                    { label: 'SEO', value: analysis.seoScore },
                    { label: 'Mobile', value: analysis.mobileScore },
                    { label: 'Social', value: analysis.socialScore },
                  ].map((s) => (
                    <div key={s.label} className="glass-panel rounded-lg p-3 text-center">
                      <div className="text-[22px] font-bold text-gradient leading-none">{s.value}</div>
                      <div className="font-mono text-[10px] text-outline uppercase tracking-wider mt-1">{s.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Summary + Recommendations */}
              {analysis?.summary && (
                <div className="glass-panel rounded-xl p-6 border-l-2 border-l-primary">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-primary text-[20px]">lightbulb</span>
                    <span className="font-mono text-[11px] text-primary uppercase tracking-wider">Assessment</span>
                  </div>
                  <p className="text-on-surface-variant text-sm leading-relaxed">{analysis.summary}</p>
                  {analysis.recommendations?.length > 0 && (
                    <ul className="mt-4 pt-4 border-t border-outline-variant space-y-3">
                      {analysis.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">build</span>
                          <div>
                            <span className="text-sm text-on-surface font-medium">{rec.solution}</span>
                            <span className="ml-2 font-mono text-[10px] text-outline uppercase">[{rec.complexity}]</span>
                            <p className="text-sm text-outline mt-0.5">{rec.rationale}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Outreach Staging */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-[11px] text-outline uppercase tracking-wider">Outreach Staging</span>
                  <div className="flex gap-1">
                    {CHANNELS.map((c) => (
                      <button
                        key={c.key}
                        onClick={() => setChannel(c.key)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                          channel === c.key
                            ? 'bg-[rgba(192,193,255,0.1)] text-primary border border-[rgba(192,193,255,0.2)]'
                            : 'text-outline hover:text-on-surface border border-transparent'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[14px]">{c.icon}</span>
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                {contactBlocked ? (
                  <div className="flex items-start gap-3 px-4 py-3 mb-3 glass-panel rounded-xl border border-[rgba(233,195,73,0.25)] text-secondary text-sm">
                    <span className="material-symbols-outlined text-[18px] mt-0.5">shield_person</span>
                    <span>{contact.reason}</span>
                  </div>
                ) : contact?.lastContactedAt ? (
                  <div className="flex items-center gap-2 mb-3 text-xs text-outline">
                    <span className="material-symbols-outlined text-[14px]">history</span>
                    Last contacted via ScoutSaaS on {new Date(contact.lastContactedAt).toLocaleDateString()}.
                  </div>
                ) : null}

                {outreachError && (
                  <div className="flex items-center gap-3 px-4 py-3 mb-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    <span>{outreachError}</span>
                  </div>
                )}

                <div className="bg-surface-container-low rounded-xl border border-outline-variant overflow-hidden focus-within:border-primary transition-colors">
                  {channel === 'EMAIL' && (
                    <>
                      <div className="flex items-center px-4 py-3 border-b border-outline-variant">
                        <span className="text-outline text-sm w-16">To:</span>
                        <span className="text-on-surface text-sm bg-surface-container-high px-2 py-1 rounded">
                          {lead.email || '—'}
                        </span>
                      </div>
                      <div className="flex items-center px-4 py-3 border-b border-outline-variant">
                        <span className="text-outline text-sm w-16">Subject:</span>
                        <input
                          type="text"
                          value={subjectDraft}
                          onChange={(e) => setSubjectDraft(e.target.value)}
                          placeholder="Subject line…"
                          className="bg-transparent border-none outline-none text-on-surface text-sm flex-1 font-medium focus:ring-0 p-0"
                        />
                      </div>
                    </>
                  )}
                  <div className="p-4 h-44">
                    <textarea
                      value={bodyDraft}
                      onChange={(e) => setBodyDraft(e.target.value)}
                      placeholder={hasAnalysis
                        ? 'Click Generate to draft outreach…'
                        : (lead.hasWebsite
                          ? 'Click Generate to draft outreach (analyze first for a sharper, audit-based pitch).'
                          : 'Click Generate — we’ll draft a “you have no website, I can fix that” pitch.')}
                      className="w-full h-full bg-transparent border-none outline-none text-on-surface-variant text-sm resize-none focus:ring-0 p-0"
                    />
                  </div>
                  <div className="bg-surface-container px-4 py-3 border-t border-outline-variant flex justify-between items-center">
                    <button
                      onClick={handleSaveDraft}
                      disabled={!currentDraft || savingDraft}
                      className="text-outline hover:text-on-surface transition-colors text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-[16px]">save</span>
                      {savingDraft ? 'Saving…' : 'Save draft'}
                    </button>
                    <div className="flex items-center gap-2">
                      {/* EMAIL: real send (only when we actually have an email) */}
                      {channel === 'EMAIL' && (
                        !lead.email ? (
                          <span className="text-[11px] font-semibold uppercase tracking-widest text-secondary inline-flex items-center gap-1" title="No email on record for this lead">
                            <span className="material-symbols-outlined text-[15px]">info</span>
                            No email — use WhatsApp
                          </span>
                        ) : currentDraft && currentDraft.status === 'REPLIED' ? (
                          <span
                            className="text-[11px] font-semibold uppercase tracking-widest text-primary flex items-center gap-1"
                            title={currentDraft.repliedAt ? `Replied ${new Date(currentDraft.repliedAt).toLocaleString()}` : 'They replied'}
                          >
                            <span className="material-symbols-outlined text-[16px]">mark_email_read</span>
                            Replied
                          </span>
                        ) : currentDraft && currentDraft.status === 'SENT' ? (
                          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#49de80] flex items-center gap-1">
                            <span className="material-symbols-outlined text-[16px]">check_circle</span>
                            Sent
                          </span>
                        ) : (
                          <button
                            onClick={handleSend}
                            disabled={sending || !gmail?.connected || contactBlocked}
                            title={contactBlocked ? contact.reason : (!gmail?.connected ? 'Connect Gmail first' : '')}
                            className="glass-panel hover:bg-surface-container-highest text-on-surface px-4 py-2 rounded text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            <span className={`material-symbols-outlined text-[16px] ${sending ? 'animate-spin' : ''}`}>
                              {sending ? 'progress_activity' : 'send'}
                            </span>
                            {sending ? 'Sending…' : 'Send'}
                          </button>
                        )
                      )}
                      {/* WHATSAPP: open wa.me (or SMS, for numbers not on WhatsApp) with the drafted message */}
                      {channel === 'WHATSAPP' && (
                        lead.phone ? (
                          <>
                            <a
                              href={smsLink(lead.phone, bodyDraft || currentDraft?.body || undefined) || undefined}
                              title={bodyDraft ? 'Text it (for numbers not on WhatsApp)' : 'Draft a message first'}
                              className={`px-3 py-2 rounded text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 transition-colors ${bodyDraft ? 'text-on-surface-variant border border-outline-variant hover:bg-surface-container-highest' : 'text-outline border border-outline-variant opacity-50 pointer-events-none'}`}
                            >
                              <span className="material-symbols-outlined text-[15px]">sms</span>
                              SMS
                            </a>
                            <a
                              href={waLink(lead.phone, bodyDraft || currentDraft?.body || undefined) || undefined}
                              target="_blank" rel="noopener noreferrer"
                              title={bodyDraft ? 'Opens WhatsApp with your drafted message' : 'Draft a message first, then open WhatsApp'}
                              className={`px-4 py-2 rounded text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 transition-colors ${bodyDraft ? 'text-[#25D366] border border-[rgba(37,211,102,0.45)] hover:bg-[rgba(37,211,102,0.12)]' : 'text-outline border border-outline-variant opacity-50 pointer-events-none'}`}
                            >
                              <span className="material-symbols-outlined text-[16px]">chat</span>
                              Open in WhatsApp
                            </a>
                          </>
                        ) : (
                          <span className="text-[11px] font-semibold uppercase tracking-widest text-outline inline-flex items-center gap-1">
                            <span className="material-symbols-outlined text-[15px]">info</span>
                            No phone on file
                          </span>
                        )
                      )}
                      {/* Copy — for the manual channels (LinkedIn / WhatsApp) */}
                      {channel !== 'EMAIL' && bodyDraft && (
                        <button
                          onClick={() => navigator.clipboard?.writeText(bodyDraft)}
                          title="Copy the message"
                          className="glass-panel hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface px-3 py-2 rounded text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5"
                        >
                          <span className="material-symbols-outlined text-[15px]">content_copy</span>
                          Copy
                        </button>
                      )}
                      <button
                        onClick={handleGenerate}
                        disabled={generatingOutreach || contactBlocked}
                        title={contactBlocked ? contact.reason : (!hasAnalysis && lead.hasWebsite ? 'Tip: Analyze first for a sharper, audit-based pitch' : '')}
                        className="bg-primary-container hover:bg-primary text-white px-5 py-2 rounded text-[11px] font-semibold uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(73,75,214,0.3)] flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${generatingOutreach ? 'animate-spin' : ''}`}>
                          {generatingOutreach ? 'progress_activity' : 'auto_awesome'}
                        </span>
                        {generatingOutreach ? 'Generating…' : currentDraft ? 'Regenerate (1 credit)' : 'Generate (1 credit)'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Follow-up sequence */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-[11px] text-outline uppercase tracking-wider">Follow-up Sequence</span>
                  {followup && (
                    <span className={`font-mono text-[11px] uppercase tracking-wider ${SEQ_STATUS_STYLE[followup.status]?.color || 'text-outline'}`}>
                      {SEQ_STATUS_STYLE[followup.status]?.label || followup.status}
                    </span>
                  )}
                </div>

                {gmail?.connected && !gmail?.canRead && (
                  <button
                    onClick={connectGmail}
                    className="w-full mb-3 flex items-center gap-2 px-4 py-2.5 glass-panel rounded-xl border border-[rgba(233,195,73,0.2)] text-secondary text-xs hover:bg-surface-container-high transition-colors text-left"
                  >
                    <span className="material-symbols-outlined text-[16px] shrink-0">sync_problem</span>
                    <span>Reply detection is off. Reconnect Gmail to auto-stop sequences (and flag replies) when a lead writes back.</span>
                  </button>
                )}

                {followupError && (
                  <div className="flex items-center gap-3 px-4 py-3 mb-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    <span>{followupError}</span>
                  </div>
                )}

                {followup ? (
                  <div className="glass-panel rounded-xl p-5 flex flex-col gap-3">
                    <ul className="space-y-2.5">
                      {followup.steps.map((step) => {
                        const style = STEP_STATUS_STYLE[step.status] || STEP_STATUS_STYLE.PENDING;
                        return (
                          <li key={step.stepOrder} className="flex items-center gap-3">
                            <span className={`material-symbols-outlined text-[18px] ${style.color}`}>{style.icon}</span>
                            <span className="text-sm text-on-surface">Day {FOLLOWUP_DAYS[step.stepOrder] ?? '?'}</span>
                            <span className="text-xs text-outline ml-auto">
                              {step.status === 'SENT' && step.sentAt
                                ? `Sent ${new Date(step.sentAt).toLocaleDateString()}`
                                : new Date(step.runAt).toLocaleDateString()}
                            </span>
                            <span className={`font-mono text-[10px] uppercase tracking-wider w-16 text-right ${style.color}`}>
                              {style.label}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    {followup.status === 'ACTIVE' ? (
                      <button
                        onClick={handleCancelFollowups}
                        disabled={followupBusy}
                        className="self-start mt-1 text-outline hover:text-error transition-colors text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${followupBusy ? 'animate-spin' : ''}`}>
                          {followupBusy ? 'progress_activity' : 'cancel'}
                        </span>
                        {followupBusy ? 'Cancelling…' : 'Cancel sequence'}
                      </button>
                    ) : (
                      <button
                        onClick={handleStartFollowups}
                        disabled={followupBusy || !gmail?.connected || !lead.email || contactBlocked}
                        title={contactBlocked ? contact.reason : (!gmail?.connected ? 'Connect Gmail first' : (!lead.email ? 'No recipient email' : ''))}
                        className="self-start mt-1 text-primary hover:text-on-surface transition-colors text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${followupBusy ? 'animate-spin' : ''}`}>
                          {followupBusy ? 'progress_activity' : 'restart_alt'}
                        </span>
                        {followupBusy ? 'Starting…' : 'Start again'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="glass-panel rounded-xl p-5 flex items-center justify-between gap-4">
                    <div className="text-sm text-outline">
                      Auto-nudge on Day 3, 7 &amp; 14 from your Gmail. Stops automatically if they reply or the lead is won/lost.
                    </div>
                    <button
                      onClick={handleStartFollowups}
                      disabled={followupBusy || !gmail?.connected || !lead.email || contactBlocked}
                      title={contactBlocked ? contact.reason : (!gmail?.connected ? 'Connect Gmail first' : (!lead.email ? 'No recipient email' : ''))}
                      className="bg-primary-container hover:bg-primary text-white px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(73,75,214,0.3)] flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                      <span className={`material-symbols-outlined text-[16px] ${followupBusy ? 'animate-spin' : ''}`}>
                        {followupBusy ? 'progress_activity' : 'schedule_send'}
                      </span>
                      {followupBusy ? 'Starting…' : 'Start follow-ups'}
                    </button>
                  </div>
                )}
              </div>

              {/* Proposal */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-[11px] text-outline uppercase tracking-wider">Proposal</span>
                  {proposal && (
                    <span className={`font-mono text-[11px] uppercase tracking-wider ${PROPOSAL_STATUS_STYLE[proposal.status]?.color || 'text-outline'}`}>
                      {PROPOSAL_STATUS_STYLE[proposal.status]?.label || proposal.status}
                    </span>
                  )}
                </div>

                {proposalError && (
                  <div className="flex items-center gap-3 px-4 py-3 mb-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    <span>{proposalError}</span>
                  </div>
                )}

                {!proposal ? (
                  <div className="glass-panel rounded-xl p-5 flex items-center justify-between gap-4">
                    <div className="text-sm text-outline">
                      Turn the audit into a client-ready proposal — problems, scope, deliverables &amp; timeline.
                    </div>
                    <button
                      onClick={handleGenerateProposal}
                      disabled={proposalBusy || !hasAnalysis}
                      title={hasAnalysis ? '' : 'Analyze the lead first'}
                      className="bg-primary-container hover:bg-primary text-white px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(73,75,214,0.3)] flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                      <span className={`material-symbols-outlined text-[16px] ${proposalBusy ? 'animate-spin' : ''}`}>
                        {proposalBusy ? 'progress_activity' : 'description'}
                      </span>
                      {proposalBusy ? 'Drafting…' : 'Generate (1 credit)'}
                    </button>
                  </div>
                ) : (
                  <div className="glass-panel rounded-xl p-5 flex flex-col gap-4">
                    <input
                      type="text"
                      value={proposalTitle}
                      onChange={(e) => setProposalTitle(e.target.value)}
                      placeholder="Proposal title"
                      className="bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface font-medium focus:border-primary outline-none focus:ring-0"
                    />

                    {proposal.content?.summary && (
                      <p className="text-sm text-on-surface-variant leading-relaxed">{proposal.content.summary}</p>
                    )}
                    {proposal.content?.scope?.length > 0 && (
                      <ul className="space-y-1.5">
                        {proposal.content.scope.map((s, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <span className="material-symbols-outlined text-[16px] text-primary mt-0.5">build</span>
                            <span>
                              <span className="text-on-surface font-medium">{s.title}</span>
                              {s.detail ? <span className="text-outline"> — {s.detail}</span> : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-outline text-sm">Price</span>
                      <input
                        type="number"
                        min="0"
                        value={proposalPrice}
                        onChange={(e) => setProposalPrice(e.target.value)}
                        placeholder="Amount (₹)"
                        className="w-40 bg-surface-container-low rounded-lg border border-outline-variant px-3 py-1.5 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
                      />
                      <span className="text-outline text-xs">{proposal.currency || 'INR'}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={handleSaveProposal}
                        disabled={proposalBusy}
                        className="glass-panel hover:bg-surface-container-highest text-on-surface px-4 py-2 rounded text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-40"
                      >
                        <span className="material-symbols-outlined text-[16px]">save</span>
                        Save
                      </button>
                      <button
                        onClick={handleGenerateProposal}
                        disabled={proposalBusy || !hasAnalysis}
                        className="text-outline hover:text-on-surface transition-colors text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-40"
                      >
                        <span className={`material-symbols-outlined text-[16px] ${proposalBusy ? 'animate-spin' : ''}`}>
                          {proposalBusy ? 'progress_activity' : 'autorenew'}
                        </span>
                        Regenerate (1 credit)
                      </button>
                      <button
                        onClick={handleShareProposal}
                        disabled={proposalBusy}
                        className="ml-auto bg-primary-container hover:bg-primary text-white px-4 py-2 rounded text-[11px] font-semibold uppercase tracking-widest flex items-center gap-1.5 disabled:opacity-40"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {shareCopied ? 'check' : 'link'}
                        </span>
                        {shareCopied ? 'Link copied' : proposal.shareToken ? 'Copy link' : 'Share'}
                      </button>
                    </div>

                    {proposal.shareToken && (
                      <div className="text-[11px] text-outline break-all">
                        {window.location.origin}/p/{proposal.shareToken}
                      </div>
                    )}

                    {proposal.status === 'SENT' && (
                      <div className="flex gap-2 pt-1 border-t border-outline-variant">
                        <button
                          onClick={() => handleProposalStatus('ACCEPTED')}
                          disabled={proposalBusy}
                          className="text-[11px] font-semibold uppercase tracking-widest text-[#49de80] hover:opacity-80 flex items-center gap-1 mt-1 disabled:opacity-40"
                        >
                          <span className="material-symbols-outlined text-[16px]">check_circle</span>
                          Mark accepted
                        </button>
                        <button
                          onClick={() => handleProposalStatus('DECLINED')}
                          disabled={proposalBusy}
                          className="text-[11px] font-semibold uppercase tracking-widest text-outline hover:text-error flex items-center gap-1 mt-1 disabled:opacity-40"
                        >
                          <span className="material-symbols-outlined text-[16px]">cancel</span>
                          Declined
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div>
                <span className="font-mono text-[11px] text-outline uppercase tracking-wider block mb-4">Notes</span>
                <div className="flex gap-2 mb-3">
                  <textarea
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Add a note…"
                    rows={2}
                    className="flex-1 bg-surface-container-low rounded-lg border border-outline-variant p-3 text-sm text-on-surface-variant resize-none focus:border-primary outline-none focus:ring-0"
                  />
                  <button
                    onClick={handleAddNote}
                    disabled={!noteBody.trim() || addingNote}
                    className="bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant text-on-surface px-4 rounded text-[11px] font-semibold uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {addingNote ? '…' : 'Add'}
                  </button>
                </div>
                {notes.length === 0 ? (
                  <p className="text-sm text-outline">No notes yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {notes.map((note) => (
                      <li key={note.id} className="glass-panel rounded-lg p-3 text-sm text-on-surface-variant whitespace-pre-wrap">
                        {note.body}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
