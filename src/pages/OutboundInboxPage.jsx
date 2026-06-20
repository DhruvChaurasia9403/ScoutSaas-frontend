import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';
import { StatusBadge, StageBadge, Spinner, EmptyState, Button } from '../components/ui/index';
import IntelDrawer from '../components/leads/IntelDrawer';

const CHANNEL_ICON = { EMAIL: 'mail', LINKEDIN: 'group', WHATSAPP: 'chat' };

function relativeTime(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleDateString();
}

function threadToLead(t) {
  return {
    id: t.orgLeadId, orgLeadId: t.orgLeadId, leadId: t.leadId,
    companyName: t.company, industry: t.category || 'Unknown',
    city: t.city, address: t.city || '—',
    email: t.contactEmail || '', phone: t.contactPhone || '',
    website: t.website || null, hasWebsite: Boolean(t.website),
    hasEmail: Boolean(t.contactEmail), hasPhone: Boolean(t.contactPhone),
    stage: t.stage,
  };
}

function ThreadListItem({ thread, active, onClick }) {
  const latest = thread.messages?.[0];
  // Prefer showing what came BACK (a reply or bounce) over our own last subject — that's what needs attention.
  const inbound = thread.messages?.find((m) => m.replySnippet);
  const previewClass = inbound
    ? thread.status === 'BOUNCED' ? 'text-error/90' : 'text-success'
    : 'text-on-surface-variant opacity-80';
  const preview = inbound
    ? `${thread.status === 'BOUNCED' ? '⚠ Bounced' : '↩ Replied'}: ${inbound.replySnippet}`
    : (latest?.subject || latest?.body || 'No messages yet');
  return (
    <button
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl relative overflow-hidden transition-all ${
        active
          ? 'bg-[rgba(99,102,241,0.1)] border border-[rgba(166,168,255,0.25)]'
          : 'hover:bg-surface-container border border-transparent hover:border-outline-variant'
      }`}
    >
      {active && <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-r" />}
      <div className="flex justify-between items-start mb-1.5 gap-2">
        <span className="font-semibold text-on-surface text-[15px] truncate">{thread.company}</span>
        <span className="text-[11px] text-outline shrink-0">{relativeTime(thread.lastActivityAt)}</span>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <StatusBadge status={thread.status} />
        <StageBadge stage={thread.stage} />
      </div>
      <p className={`text-[13px] line-clamp-2 ${previewClass}`}>{preview}</p>
    </button>
  );
}

function MessageBubble({ message }) {
  return (
    <div className="flex gap-4 max-w-3xl">
      <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-1 bg-[rgba(99,102,241,0.15)] text-primary border border-[rgba(166,168,255,0.25)]">
        <span className="material-symbols-outlined text-[18px]">{CHANNEL_ICON[message.channel] || 'mail'}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-2 gap-3">
          <span className="font-semibold text-on-surface text-[14px]">
            You · <span className="text-outline font-normal">{message.channel}</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <StatusBadge status={message.status} />
            <span className="text-[11px] text-outline">{relativeTime(message.sentAt || message.createdAt)}</span>
          </div>
        </div>
        <div className="p-5 rounded-2xl rounded-tl-sm text-[14px] leading-relaxed text-on-surface-variant glass">
          {message.subject && <div className="text-on-surface font-semibold mb-2">{message.subject}</div>}
          <div className="whitespace-pre-wrap">{message.body}</div>
        </div>

        {/* Inbound result: a genuine reply (show what they said) or a bounce (address didn't exist). */}
        {message.status === 'BOUNCED' ? (
          <div className="mt-3 p-4 rounded-2xl border border-[rgba(255,138,138,0.3)] bg-[rgba(255,138,138,0.08)]">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-error mb-1.5">
              <span className="material-symbols-outlined text-[16px]">error</span>
              Didn’t deliver — address or domain not found
            </div>
            {message.replySnippet && (
              <div className="text-[12px] text-on-surface-variant whitespace-pre-wrap line-clamp-4">{message.replySnippet}</div>
            )}
            <div className="text-[11px] text-outline mt-1.5">
              We’ve stopped emailing this address and removed it from the lead — reach them by phone or WhatsApp instead.
            </div>
          </div>
        ) : message.replySnippet ? (
          <div className="mt-3 ml-6 p-4 rounded-2xl rounded-tl-sm border border-[rgba(52,211,153,0.25)] bg-[rgba(52,211,153,0.06)]">
            <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-success mb-1.5">
              <span className="material-symbols-outlined text-[16px]">mark_email_read</span>
              {message.replyFrom || 'They'} replied {message.repliedAt ? relativeTime(message.repliedAt) : ''}
            </div>
            <div className="text-[13px] text-on-surface whitespace-pre-wrap">{message.replySnippet}</div>
          </div>
        ) : message.repliedAt ? (
          <div className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-success">
            <span className="material-symbols-outlined text-[16px]">mark_email_read</span>
            Lead replied {relativeTime(message.repliedAt)}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function OutboundInboxPage() {
  const { activeOrg } = useSession();
  const orgId = activeOrg?.organizationId;

  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [drawerLead, setDrawerLead] = useState(null);

  async function load() {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.listInbox(orgId);
      setThreads(data || []);
      setActiveId((prev) => prev || data?.[0]?.orgLeadId || null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* on org */ }, [orgId]);

  // Triage tabs: only show the ones that actually have threads (plus All).
  const counts = useMemo(() => {
    const c = { ALL: threads.length, REPLIED: 0, SENT: 0, BOUNCED: 0 };
    threads.forEach((t) => { if (c[t.status] != null) c[t.status] += 1; });
    return c;
  }, [threads]);

  const TABS = [
    { key: 'ALL', label: 'All' },
    { key: 'REPLIED', label: 'Replied' },
    { key: 'SENT', label: 'Sent' },
    { key: 'BOUNCED', label: 'Bounced' },
  ].filter((t) => t.key === 'ALL' || counts[t.key] > 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      return t.company?.toLowerCase().includes(q) || t.contactEmail?.toLowerCase().includes(q);
    });
  }, [threads, query, statusFilter]);

  const active = threads.find((t) => t.orgLeadId === activeId);

  return (
    <div className="flex-1 flex h-full overflow-hidden">
      {/* ── Thread list (full-width on mobile; hidden once a thread is open) ── */}
      <div className={`${active ? 'hidden lg:flex' : 'flex'} w-full lg:w-[400px] h-full border-r border-outline-variant bg-surface-container flex-col shrink-0`}>
        <div className="h-20 px-6 flex items-center justify-between border-b border-outline-variant shrink-0">
          <h2 className="text-[22px] font-bold text-on-surface">Inbox</h2>
          <span className="font-mono text-[11px] text-outline uppercase tracking-wider">{threads.length} threads</span>
        </div>
        <div className="px-4 py-3 border-b border-outline-variant">
          <div className="glass rounded-full flex items-center px-4 py-2.5">
            <span className="material-symbols-outlined text-outline text-[18px] mr-2">search</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search companies…"
              className="bg-transparent border-none outline-none text-on-surface placeholder:text-outline w-full text-[13px] focus:ring-0"
            />
          </div>
          {TABS.length > 1 && (
            <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setStatusFilter(t.key)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                    statusFilter === t.key
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {t.label}
                  <span className={`text-[10px] ${statusFilter === t.key ? 'opacity-80' : 'opacity-60'}`}>{counts[t.key]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="overflow-y-auto flex-1 p-2 space-y-1">
          {loading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : error ? (
            <div className="px-4 py-3 text-error text-sm">{error}</div>
          ) : filtered.length === 0 ? (
            <EmptyState icon="forward_to_inbox" title="No conversations yet">
              Generate and send outreach from a lead to start a thread.
            </EmptyState>
          ) : (
            filtered.map((t) => (
              <ThreadListItem key={t.orgLeadId} thread={t} active={t.orgLeadId === activeId} onClick={() => setActiveId(t.orgLeadId)} />
            ))
          )}
        </div>
      </div>

      {/* ── Thread view (full-screen on mobile; back button returns to the list) ── */}
      <div className={`${active ? 'flex' : 'hidden lg:flex'} flex-1 flex-col h-full bg-surface relative overflow-hidden grid-bg`}>
        {active ? (
          <>
            <div className="h-16 sm:h-20 px-3 sm:px-6 lg:px-8 flex items-center justify-between border-b border-outline-variant shrink-0 bg-surface/90 backdrop-blur-sm z-10">
              <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                <button
                  onClick={() => setActiveId(null)}
                  aria-label="Back to inbox"
                  className="lg:hidden -ml-1 w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high active:scale-95 transition shrink-0"
                >
                  <span className="material-symbols-outlined">arrow_back</span>
                </button>
                <div className="w-11 h-11 rounded-full bg-[rgba(99,102,241,0.15)] flex items-center justify-center text-primary border border-[rgba(166,168,255,0.25)] font-bold shrink-0">
                  {active.company?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[17px] font-bold text-on-surface truncate">{active.company}</h2>
                  <div className="flex items-center gap-2 text-on-surface-variant text-[12px]">
                    <span className="truncate">{active.contactEmail || active.contactPhone || active.city || '—'}</span>
                    <span className="w-1 h-1 rounded-full bg-surface-container-highest shrink-0" />
                    <StageBadge stage={active.stage} />
                  </div>
                </div>
              </div>
              <Button variant="outline" size="sm" icon="bolt" onClick={() => setDrawerLead(threadToLead(active))} className="shrink-0">
                Audit &amp; reply
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 lg:space-y-8">
              {(active.messages || []).map((m) => <MessageBubble key={m.id} message={m} />)}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState icon="forward_to_inbox" title="Select a conversation">
              Pick a thread on the left to view its outreach history.
            </EmptyState>
          </div>
        )}
      </div>

      <IntelDrawer lead={drawerLead} onClose={() => setDrawerLead(null)} onChanged={load} />
    </div>
  );
}
