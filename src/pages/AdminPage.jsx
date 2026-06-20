import { lazy, Suspense, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { ErrorBoundary } from '../components/ui/index';

// Lightweight cobe globe, lazy-loaded as its own chunk after the console paints.
const CobeGlobe = lazy(() => import('../components/admin/CobeGlobe'));

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString();
}

function LayerPill({ active, color, label, onClick, title }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
        active ? 'bg-surface-container-highest border-outline-variant text-on-surface' : 'bg-surface-container border-outline-variant text-outline'
      }`}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ background: color, boxShadow: active ? `0 0 8px ${color}` : 'none', opacity: active ? 1 : 0.4 }}
      />
      {label}
    </button>
  );
}

function GlobeFallback({ loading }) {
  return (
    <div className="w-full h-full flex items-center justify-center relative">
      <div className="w-44 h-44 rounded-full bg-gradient-to-br from-primary-container to-tertiary blur-2xl opacity-30" />
      {loading && (
        <span className="material-symbols-outlined text-[28px] animate-spin text-primary absolute">progress_activity</span>
      )}
    </div>
  );
}

const PLAN_CODES = ['FREE', 'FREELANCER', 'PRO', 'AGENCY', 'SCALE'];

function AdjustModal({ org, onClose, onAdjusted, onPlanChanged }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [planCode, setPlanCode] = useState(org.planCode || 'FREE');
  const [planBusy, setPlanBusy] = useState(false);
  const [planMsg, setPlanMsg] = useState(null);

  async function assignPlan() {
    setPlanBusy(true);
    setPlanMsg(null);
    try {
      const view = await api.adminAssignPlan(org.id, planCode);
      const code = view?.planCode || planCode;
      setPlanMsg(`Now on ${code}. Monthly allowance granted.`);
      onPlanChanged?.(org.id, code);
    } catch (e) {
      setPlanMsg(e.message);
    } finally {
      setPlanBusy(false);
    }
  }

  async function submit() {
    const value = parseInt(amount, 10);
    if (!value) { setError('Enter a non-zero amount (negative to deduct).'); return; }
    if (!reason.trim()) { setError('A reason is required (it is audited).'); return; }
    setBusy(true);
    setError(null);
    try {
      const updated = await api.adminAdjustCredits(org.id, value, reason.trim());
      onAdjusted(updated);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-7 py-5 border-b border-outline-variant flex justify-between items-center">
          <div>
            <div className="text-[18px] font-bold text-on-surface">{org.name}</div>
            <div className="text-xs text-outline">{org.ownerEmail}</div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-full glass-panel flex items-center justify-center hover:bg-surface-container-highest">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-7 flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-panel rounded-lg p-3 text-center">
              <div className="text-[22px] font-bold text-secondary leading-none">{org.creditBalance}</div>
              <div className="font-mono text-[10px] text-outline uppercase mt-1">Credits</div>
            </div>
            <div className="glass-panel rounded-lg p-3 text-center">
              <div className="text-[22px] font-bold text-gradient leading-none">{org.dashboard?.funnel?.discovered ?? 0}</div>
              <div className="font-mono text-[10px] text-outline uppercase mt-1">Leads</div>
            </div>
            <div className="glass-panel rounded-lg p-3 text-center">
              <div className="text-[22px] font-bold text-success leading-none">{org.dashboard?.funnel?.won ?? 0}</div>
              <div className="font-mono text-[10px] text-outline uppercase mt-1">Won</div>
            </div>
          </div>

          <div>
            <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">Members</div>
            <ul className="space-y-1">
              {(org.members || []).map((m) => (
                <li key={m.userId} className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant">{m.email}</span>
                  <span className="font-mono text-[10px] text-primary uppercase">{m.role}</span>
                </li>
              ))}
            </ul>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3 py-2 glass-panel rounded-lg border border-[rgba(255,180,171,0.2)] text-error text-sm">
              <span className="material-symbols-outlined text-[16px]">error</span>{error}
            </div>
          )}

          <div className="border-t border-outline-variant pt-4">
            <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">Adjust credits</div>
            <div className="flex gap-2">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="± amount"
                className="w-28 bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
              />
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason (audited)"
                className="flex-1 bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
              />
              <button
                onClick={submit}
                disabled={busy}
                className="bg-primary-container hover:bg-primary text-white px-5 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40"
              >
                {busy ? '…' : 'Apply'}
              </button>
            </div>
            <p className="text-[11px] text-outline mt-2">Use a negative amount to deduct. Recorded on the credit ledger.</p>
          </div>

          <div className="border-t border-outline-variant pt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-[10px] text-outline uppercase tracking-wider">Plan</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-primary">Current: {org.planCode || 'FREE'}</span>
            </div>
            <div className="flex gap-2">
              <select
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value)}
                className="flex-1 bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
              >
                {PLAN_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button
                onClick={assignPlan}
                disabled={planBusy}
                className="bg-primary-container hover:bg-primary text-white px-5 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40"
              >
                {planBusy ? '…' : 'Assign'}
              </button>
            </div>
            {planMsg && <p className="text-[11px] text-on-surface-variant mt-2">{planMsg}</p>}
            <p className="text-[11px] text-outline mt-1">Grants the plan's monthly allowance immediately. (Manual until Stripe.)</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Operator kill-switch — pause/resume ALL outbound platform email (in-app notifications keep working).
function MailControlCard() {
  const [paused, setPaused] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.adminMailControl().then((r) => setPaused(r.emailsPaused)).catch(() => setPaused(false)); }, []);

  async function toggle() {
    setBusy(true);
    try {
      const r = await api.adminSetMailPaused(!paused);
      setPaused(r.emailsPaused);
    } catch { /* ignore */ } finally { setBusy(false); }
  }

  return (
    <section className="glass-panel rounded-2xl p-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-2.5">
          <span className={`material-symbols-outlined text-[20px] mt-0.5 ${paused ? 'text-error' : 'text-success'}`}>
            {paused ? 'unsubscribe' : 'mark_email_read'}
          </span>
          <div>
            <h2 className="text-[15px] font-bold text-on-surface">Outbound email</h2>
            <p className="text-[12px] text-outline mt-0.5 max-w-md">
              {paused === null ? 'Checking…'
                : paused
                  ? 'PAUSED — no platform emails are being sent. In-app notifications still work.'
                  : 'Active — platform emails (welcome, receipts, renewals, broadcasts) are sending normally.'}
            </p>
          </div>
        </div>
        <button
          onClick={toggle}
          disabled={busy || paused === null}
          className={`px-5 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest shrink-0 disabled:opacity-40 ${
            paused ? 'bg-success/90 hover:bg-success text-white' : 'border border-error/40 text-error hover:bg-error/10'
          }`}
        >
          {busy ? '…' : paused ? 'Resume emails' : 'Pause all emails'}
        </button>
      </div>
    </section>
  );
}

// Operator broadcast — emails a one-off announcement to every registered user.
function BroadcastCard() {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { recipients } | { error }

  async function send() {
    if (!message.trim()) { setResult({ error: 'Write a message first.' }); return; }
    if (!window.confirm('Send this announcement email to ALL registered users?')) return;
    setBusy(true);
    setResult(null);
    try {
      const r = await api.adminBroadcast(subject.trim(), message.trim());
      setResult({ recipients: r.recipients });
      setSubject('');
      setMessage('');
    } catch (e) {
      setResult({ error: e.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="glass-panel rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-primary text-[18px]">campaign</span>
        <h2 className="text-[15px] font-bold text-on-surface">Broadcast to all users</h2>
      </div>
      <p className="text-[12px] text-outline mb-4">Sends a one-off announcement email from ScoutSaaS to every registered user.</p>
      <div className="flex flex-col gap-3">
        <input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (optional)"
          className="bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0"
        />
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Your message to all users…"
          rows={4}
          className="bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0 resize-y"
        />
        <div className="flex items-center justify-between gap-3">
          {result?.recipients != null ? (
            <span className="text-success text-[13px] inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              Queued to {result.recipients} user{result.recipients === 1 ? '' : 's'}
            </span>
          ) : result?.error ? (
            <span className="text-error text-[13px] inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">error</span>{result.error}
            </span>
          ) : <span />}
          <button
            onClick={send}
            disabled={busy}
            className="bg-primary-container hover:bg-primary text-white px-5 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <span className={`material-symbols-outlined text-[16px] ${busy ? 'animate-spin' : ''}`}>{busy ? 'progress_activity' : 'send'}</span>
            {busy ? 'Sending…' : 'Send to all'}
          </button>
        </div>
      </div>
    </section>
  );
}

// Product reviews — private feedback today; publish toggles surface them as testimonials later.
function FeedbackAdminCard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.adminFeedback().then(setData).catch((e) => setError(e.message));
  }, []);

  async function togglePublish(item) {
    try {
      await api.adminPublishFeedback(item.id, !item.published);
      setData((d) => ({ ...d, items: d.items.map((i) => (i.id === item.id ? { ...i, published: !i.published } : i)) }));
    } catch { /* ignore */ }
  }

  const items = data?.items || [];
  return (
    <section className="glass-panel rounded-2xl p-6">
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[18px]">reviews</span>
          <h2 className="text-[15px] font-bold text-on-surface">User feedback</h2>
        </div>
        {data?.summary && (
          <span className="text-[12px] text-on-surface-variant inline-flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] icon-filled text-secondary">star</span>
            <strong className="text-on-surface">{data.summary.averageRating}</strong> · {data.summary.count} review{data.summary.count === 1 ? '' : 's'}
          </span>
        )}
      </div>
      <p className="text-[12px] text-outline mb-4">Private improvement feedback. “Publish” marks a review for use as a public testimonial later.</p>

      {error ? (
        <p className="text-error text-[13px]">{error}</p>
      ) : items.length === 0 ? (
        <p className="text-outline text-[13px]">No feedback yet.</p>
      ) : (
        <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto">
          {items.map((f) => (
            <div key={f.id} className="rounded-xl border border-outline-variant bg-surface-container-low p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span key={n} className={`material-symbols-outlined text-[15px] ${f.rating >= n ? 'icon-filled text-secondary' : 'text-outline'}`}>star</span>
                  ))}
                </div>
                <button
                  onClick={() => togglePublish(f)}
                  className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-full border transition-colors ${
                    f.published
                      ? 'border-success/40 text-success bg-success/10'
                      : 'border-outline-variant text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {f.published ? 'Published' : 'Publish'}
                </button>
              </div>
              {f.comment && <p className="text-[13px] text-on-surface whitespace-pre-wrap mb-1.5">{f.comment}</p>}
              <div className="text-[11px] text-outline">{f.userName} · {f.userEmail}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// Support tickets — triage tabs (Open / In progress / Resolved), paginated so it scales past 10k+.
const TICKET_TABS = [
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];
function TicketsCard() {
  const [tab, setTab] = useState('OPEN');
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);

  async function fetchPage(status, pageIndex) {
    const data = await api.adminTickets(status, pageIndex);
    setCounts(data.counts || {});
    setItems((prev) => (pageIndex === 0 ? data.items : [...prev, ...data.items]));
    setHasMore((data.items || []).length >= 30); // page size is 30
    setPage(pageIndex);
  }

  useEffect(() => {
    setLoading(true);
    fetchPage(tab, 0).catch(() => setItems([])).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Auto-shift: changing a ticket's status moves it OUT of the current tab and updates the badges.
  async function changeStatus(id, newStatus) {
    const prev = items.find((t) => t.id === id);
    if (!prev || prev.status === newStatus) return;
    setItems((list) => list.filter((t) => t.id !== id)); // leaves the current tab immediately
    setCounts((c) => ({ ...c, [prev.status]: Math.max(0, (c[prev.status] || 1) - 1), [newStatus]: (c[newStatus] || 0) + 1 }));
    try {
      await api.adminUpdateTicket(id, newStatus);
    } catch {
      fetchPage(tab, 0).catch(() => {}); // revert by reloading on failure
    }
  }

  return (
    <section className="glass-panel rounded-2xl p-6">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="text-[15px] font-bold text-on-surface">Support tickets</h2>
      </div>
      <div className="flex items-center gap-1.5 mb-4 overflow-x-auto no-scrollbar">
        {TICKET_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
              tab === t.key ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {t.label}
            <span className={`text-[10px] ${tab === t.key ? 'opacity-80' : 'opacity-60'}`}>{counts[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><span className="material-symbols-outlined animate-spin text-primary">progress_activity</span></div>
      ) : items.length === 0 ? (
        <p className="text-sm text-outline">No {TICKET_TABS.find((t) => t.key === tab)?.label.toLowerCase()} tickets.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((t) => (
            <div key={t.id} className="rounded-xl border border-outline-variant p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-semibold text-on-surface text-[14px]">{t.subject}</div>
                  <div className="text-[12px] text-outline truncate">
                    {t.userEmail} · {fmtDate(t.createdAt)}{t.pageUrl ? ` · ${t.pageUrl}` : ''}
                  </div>
                </div>
                <select
                  value={t.status}
                  onChange={(e) => changeStatus(t.id, e.target.value)}
                  className="bg-surface-container-low border border-outline-variant rounded-lg px-2 py-1 text-[11px] text-on-surface focus:border-primary outline-none shrink-0"
                >
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="RESOLVED">Resolved</option>
                </select>
              </div>
              <p className="text-[13px] text-on-surface-variant mt-2 whitespace-pre-wrap">{t.description}</p>
            </div>
          ))}
          {hasMore && (
            <button
              onClick={() => fetchPage(tab, page + 1)}
              className="self-center text-[12px] font-semibold text-primary hover:underline mt-1"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </section>
  );
}

// Platform pricing: edit each plan's price + monthly credits, and schedule % offers.
function PricingAdmin() {
  const [plans, setPlans] = useState(null);
  const [edits, setEdits] = useState({});
  const [offers, setOffers] = useState([]);
  const [savingCode, setSavingCode] = useState(null);
  const [msg, setMsg] = useState(null);
  const [percent, setPercent] = useState('');
  const [label, setLabel] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [offerBusy, setOfferBusy] = useState(false);

  function loadOffers() { api.adminListOffers().then(setOffers).catch(() => {}); }
  function loadPlans() {
    api.getPricing().then((p) => {
      setPlans(p.plans || []);
      const e = {};
      (p.plans || []).forEach((pl) => { e[pl.code] = { price: (pl.priceUsdCents / 100).toString(), credits: String(pl.monthlyCredits) }; });
      setEdits(e);
    }).catch(() => {});
  }
  useEffect(() => { loadPlans(); loadOffers(); }, []);

  async function savePlan(code) {
    const e = edits[code];
    if (!e) return;
    setSavingCode(code);
    setMsg(null);
    try {
      await api.adminUpdatePlan(code, Math.round(parseFloat(e.price || '0') * 100), parseInt(e.credits || '0', 10));
      setMsg(`${code} saved.`);
      loadPlans();
    } catch (err) { setMsg(err.message); } finally { setSavingCode(null); }
  }

  async function schedule() {
    setOfferBusy(true);
    setMsg(null);
    try {
      await api.adminScheduleOffer(parseInt(percent, 10), label.trim() || null,
        new Date(startsAt).toISOString(), new Date(endsAt).toISOString());
      setPercent(''); setLabel(''); setStartsAt(''); setEndsAt('');
      loadOffers();
    } catch (err) { setMsg(err.message); } finally { setOfferBusy(false); }
  }

  async function cancel(id) {
    await api.adminCancelOffer(id).catch(() => {});
    loadOffers();
  }

  const field = 'bg-surface-container-low rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-primary outline-none focus:ring-0';

  return (
    <section className="glass-panel rounded-2xl p-6">
      <div className="flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-primary text-[18px]">sell</span>
        <h2 className="text-[15px] font-bold text-on-surface">Plans &amp; offers</h2>
      </div>
      <p className="text-[12px] text-outline mb-4">Edit each plan's price + monthly credits, and schedule a limited-time % offer (all users are emailed when it starts).</p>
      {msg && <p className="text-[12px] text-on-surface-variant mb-3">{msg}</p>}

      {/* Plan editor */}
      <div className="flex flex-col gap-2 mb-6">
        {(plans || []).map((pl) => (
          <div key={pl.code} className="flex items-center gap-2 flex-wrap">
            <span className="w-24 text-[13px] font-semibold text-on-surface">{pl.name}</span>
            <span className="text-[11px] text-outline">$</span>
            <input type="number" value={edits[pl.code]?.price ?? ''} onChange={(e) => setEdits((s) => ({ ...s, [pl.code]: { ...s[pl.code], price: e.target.value } }))} className={`w-24 ${field}`} placeholder="price" />
            <input type="number" value={edits[pl.code]?.credits ?? ''} onChange={(e) => setEdits((s) => ({ ...s, [pl.code]: { ...s[pl.code], credits: e.target.value } }))} className={`w-28 ${field}`} placeholder="credits/mo" />
            <button onClick={() => savePlan(pl.code)} disabled={savingCode === pl.code} className="bg-primary-container hover:bg-primary text-white px-4 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">{savingCode === pl.code ? '…' : 'Save'}</button>
          </div>
        ))}
      </div>

      {/* Offer scheduler */}
      <div className="border-t border-outline-variant pt-4">
        <div className="font-mono text-[10px] text-outline uppercase tracking-wider mb-2">Schedule an offer</div>
        <div className="flex items-end gap-2 flex-wrap">
          <input type="number" value={percent} onChange={(e) => setPercent(e.target.value)} className={`w-20 ${field}`} placeholder="% off" />
          <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className={`flex-1 min-w-[140px] ${field}`} placeholder="Label (e.g. Launch week)" />
          <label className="text-[10px] text-outline">Start<input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={`block ${field}`} /></label>
          <label className="text-[10px] text-outline">End<input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={`block ${field}`} /></label>
          <button onClick={schedule} disabled={offerBusy || !percent || !startsAt || !endsAt} className="bg-primary-container hover:bg-primary text-white px-4 py-2 rounded-lg text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">{offerBusy ? '…' : 'Schedule'}</button>
        </div>
        {offers.length > 0 && (
          <ul className="mt-4 space-y-2">
            {offers.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-on-surface-variant">
                  <span className="text-secondary font-semibold">{o.percentOff}% off</span>{o.label ? ` · ${o.label}` : ''} · {new Date(o.startsAt).toLocaleDateString()}–{new Date(o.endsAt).toLocaleDateString()}
                  {o.active && <span className="ml-2 text-[10px] font-mono uppercase text-success">live</span>}
                </span>
                <button onClick={() => cancel(o.id)} className="text-outline hover:text-error text-[11px] font-semibold uppercase tracking-widest">Cancel</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [orgs, setOrgs] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error | forbidden
  const [detail, setDetail] = useState(null);
  const [geo, setGeo] = useState(null);
  const [layers, setLayers] = useState({ businesses: true, users: true });
  // The WebGL globe renders continuously — load it only on demand so opening Admin is instant.
  const [showGlobe, setShowGlobe] = useState(false);
  const [search, setSearch] = useState('');
  const [orgsLoading, setOrgsLoading] = useState(false);

  function load() {
    setStatus('loading');
    Promise.all([api.adminStats(), api.adminListOrgs()])
      .then(([s, o]) => { setStats(s); setOrgs(o); setStatus('ready'); })
      .catch((e) => setStatus(e.status === 403 ? 'forbidden' : 'error'));
    // Globe is best-effort — a failure here must not break the console. (Tickets load in their own card.)
    api.adminGeo().then(setGeo).catch(() => setGeo({ businesses: [], users: [] }));
  }

  // Debounced server-side org search (by name / owner email).
  useEffect(() => {
    if (status !== 'ready') return undefined;
    setOrgsLoading(true);
    const t = setTimeout(() => {
      api.adminListOrgs(search)
        .then(setOrgs)
        .catch(() => {})
        .finally(() => setOrgsLoading(false));
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => { load(); }, []);

  async function openDetail(orgId) {
    try {
      setDetail(await api.adminOrgDetail(orgId));
    } catch {
      /* ignore */
    }
  }

  function handleAdjusted(updated) {
    setDetail(updated);
    setOrgs((prev) => (prev || []).map((o) => (o.id === updated.id ? { ...o, creditBalance: updated.creditBalance } : o)));
  }

  function handlePlanChanged(orgId, planCode) {
    setDetail((d) => (d && d.id === orgId ? { ...d, planCode } : d));
    setOrgs((prev) => (prev || []).map((o) => (o.id === orgId ? { ...o, planCode } : o)));
  }

  const biz = geo?.businesses || [];
  const usr = geo?.users || [];
  const bizTotal = biz.reduce((s, p) => s + (p.count || 0), 0);
  const usrTotal = usr.reduce((s, p) => s + (p.count || 0), 0);
  const topCity = biz.length ? biz.reduce((a, b) => (b.count > a.count ? b : a)) : null;

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto relative grid-bg">
      <div className="fixed top-[-20%] left-[20%] w-[800px] h-[800px] bg-primary rounded-full blur-[150px] opacity-[0.05] pointer-events-none z-0 animate-glow-drift" />
      <div className="max-w-[1100px] mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col gap-6 lg:gap-8 z-10 relative">

        <header>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-primary text-[22px]">shield_person</span>
            <span className="font-mono text-[11px] text-primary uppercase tracking-widest">Admin (Platform)</span>
          </div>
          <h1 className="text-[26px] font-bold text-on-surface">Platform console</h1>
        </header>

        {status === 'loading' && (
          <div className="flex items-center justify-center py-20 text-outline">
            <span className="material-symbols-outlined text-[36px] animate-spin text-primary">progress_activity</span>
          </div>
        )}

        {status === 'forbidden' && (
          <div className="flex items-center gap-3 px-4 py-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">lock</span>
            <span>You don’t have platform admin access.</span>
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-center gap-3 px-4 py-3 glass-panel rounded-xl border border-[rgba(255,180,171,0.2)] text-error text-sm">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>Couldn’t load the console. Try again shortly.</span>
          </div>
        )}

        {status === 'ready' && (
          <>
            {/* ── Platform performance ── */}
            <div>
              <div className="flex items-center gap-2 mb-3 text-[11px] font-mono uppercase tracking-wider text-outline">
                <span className="material-symbols-outlined text-primary text-[16px]">monitoring</span>
                Platform performance
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Organizations', value: stats.organizations, icon: 'corporate_fare' },
                  { label: 'Users', value: stats.users, icon: 'group' },
                  { label: 'Leads in pool', value: stats.leadsInPool, icon: 'travel_explore' },
                  { label: 'Credits bought', value: stats.creditsPurchased, icon: 'shopping_cart' },
                  { label: 'Credits used', value: stats.creditsConsumed, icon: 'bolt' },
                  { label: 'Outstanding', value: stats.creditsOutstanding, icon: 'account_balance_wallet' },
                ].map((s) => (
                  <div key={s.label} className="glass-panel rounded-xl p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] text-outline uppercase tracking-wider mb-2">
                      <span className="material-symbols-outlined text-[14px] text-primary">{s.icon}</span>
                      {s.label}
                    </div>
                    <div className="text-[24px] font-bold text-on-surface leading-none">{(s.value ?? 0).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Global activity globe ── */}
            <section
              className="relative rounded-2xl overflow-hidden glass-panel-elevated border border-outline-variant"
              style={{ height: 520 }}
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(99,102,241,0.14),transparent_62%)] pointer-events-none z-10" />

              <div className="absolute top-0 left-0 right-0 z-20 flex items-start justify-between p-6 pointer-events-none">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="material-symbols-outlined text-primary text-[18px]">public</span>
                    <span className="font-mono text-[10px] text-primary uppercase tracking-widest">Global activity</span>
                  </div>
                  <h2 className="text-[20px] font-bold text-on-surface">Where ScoutSaaS is working</h2>
                </div>
                <div className="flex gap-2 pointer-events-auto">
                  <LayerPill
                    active={layers.businesses}
                    color="#7c83ff"
                    label={`Businesses · ${bizTotal}`}
                    onClick={() => setLayers((l) => ({ ...l, businesses: !l.businesses }))}
                  />
                  <LayerPill
                    active={layers.users && usrTotal > 0}
                    color="#34d3ee"
                    label={`Users · ${usrTotal}`}
                    title={usrTotal === 0 ? 'User locations appear once IP geolocation is enabled' : undefined}
                    onClick={() => setLayers((l) => ({ ...l, users: !l.users }))}
                  />
                </div>
              </div>

              <div className="absolute inset-0">
                {showGlobe ? (
                  <ErrorBoundary fallback={<GlobeFallback />}>
                    <Suspense fallback={<GlobeFallback loading />}>
                      {geo ? (
                        <CobeGlobe
                          businesses={layers.businesses ? biz : []}
                          users={layers.users ? usr : []}
                        />
                      ) : (
                        <GlobeFallback loading />
                      )}
                    </Suspense>
                  </ErrorBoundary>
                ) : (
                  // Lightweight, static placeholder — no WebGL until the operator asks for it.
                  <div className="w-full h-full flex flex-col items-center justify-center gap-5">
                    <div className="w-44 h-44 rounded-full bg-gradient-to-br from-primary-container to-tertiary blur-2xl opacity-30" />
                    <button
                      onClick={() => setShowGlobe(true)}
                      className="pointer-events-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-container hover:bg-primary text-white text-[12px] font-semibold uppercase tracking-widest transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">public</span>
                      Show live globe
                    </button>
                    <p className="text-[11px] text-outline">Interactive WebGL — loads on demand to keep the console snappy.</p>
                  </div>
                )}
              </div>

              <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between p-6 pointer-events-none">
                <div className="flex items-center gap-4 text-[11px] text-outline font-mono uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: '#7c83ff', boxShadow: '0 0 8px #7c83ff' }} />
                    Businesses
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: '#34d3ee', boxShadow: '0 0 8px #34d3ee' }} />
                    Users
                  </span>
                  <span className="opacity-60">drag to spin · hover a point</span>
                </div>
                {topCity && (
                  <span className="text-[11px] text-outline font-mono uppercase tracking-wider">
                    Top: {topCity.label || '—'} · {topCity.count}
                  </span>
                )}
              </div>
            </section>

            <section className="glass-panel rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-outline-variant flex items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                  <span className="material-symbols-outlined text-[18px] text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by org name or owner email…"
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-9 pr-8 py-2 text-sm text-on-surface placeholder:text-outline focus:border-primary outline-none focus:ring-0"
                  />
                  {search && (
                    <button onClick={() => setSearch('')} title="Clear" className="absolute right-2 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface">
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  )}
                </div>
                <span className="font-mono text-[10px] text-outline uppercase tracking-wider">
                  {orgsLoading ? 'searching…' : `${(orgs || []).length} shown${(orgs || []).length >= 200 ? '+ · search to narrow' : ''}`}
                </span>
              </div>
              <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[720px]">
                <thead>
                  <tr className="text-left text-outline font-mono text-[10px] uppercase tracking-wider border-b border-outline-variant">
                    <th className="px-5 py-3 font-medium">Organization</th>
                    <th className="px-5 py-3 font-medium">Owner</th>
                    <th className="px-5 py-3 font-medium">Plan</th>
                    <th className="px-5 py-3 font-medium text-center">Members</th>
                    <th className="px-5 py-3 font-medium text-right">Credits</th>
                    <th className="px-5 py-3 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {(orgs || []).map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => openDetail(o.id)}
                      className="border-b border-outline-variant hover:bg-surface-container cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3">
                        <span className="text-on-surface">{o.name}</span>
                        {o.personal && <span className="ml-2 font-mono text-[9px] text-outline uppercase">personal</span>}
                      </td>
                      <td className="px-5 py-3 text-on-surface-variant">{o.ownerEmail}</td>
                      <td className="px-5 py-3">
                        <span className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          o.planCode && o.planCode !== 'FREE'
                            ? 'text-primary border-[rgba(99,102,241,0.3)] bg-[rgba(99,102,241,0.08)]'
                            : 'text-outline border-outline-variant'
                        }`}>{o.planCode || 'FREE'}</span>
                      </td>
                      <td className="px-5 py-3 text-center text-on-surface-variant">{o.memberCount}</td>
                      <td className="px-5 py-3 text-right font-mono text-secondary">{o.creditBalance}</td>
                      <td className="px-5 py-3 text-outline">{fmtDate(o.createdAt)}</td>
                    </tr>
                  ))}
                  {orgs?.length === 0 && (
                    <tr><td colSpan={6} className="px-5 py-8 text-center text-outline">{search ? 'No organizations match your search.' : 'No organizations yet.'}</td></tr>
                  )}
                </tbody>
              </table>
              </div>
            </section>

            {/* ── Plans & offers ── */}
            <PricingAdmin />

            {/* ── Email kill-switch ── */}
            <MailControlCard />

            {/* ── Broadcast ── */}
            <BroadcastCard />

            {/* ── User feedback ── */}
            <FeedbackAdminCard />

            {/* ── Support tickets ── */}
            <TicketsCard />
          </>
        )}
      </div>

      {detail && <AdjustModal org={detail} onClose={() => setDetail(null)} onAdjusted={handleAdjusted} onPlanChanged={handlePlanChanged} />}
    </div>
  );
}
