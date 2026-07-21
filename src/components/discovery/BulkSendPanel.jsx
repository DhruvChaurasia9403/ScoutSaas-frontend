import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';

const PAUSE_LABEL = {
  DAILY_CAP: 'Paused — daily Gmail limit reached; resumes automatically tomorrow.',
  INSUFFICIENT_CREDITS: 'Paused — out of credits; top up and it resumes automatically.',
  GMAIL_DISCONNECTED: 'Paused — reconnect your Gmail to resume.',
};

function Warn({ children }) {
  return (
    <div className="text-[12px] text-secondary bg-[rgba(255,198,92,0.1)] border border-[rgba(255,198,92,0.25)] rounded-lg px-3 py-2 mt-2">
      {children}
    </div>
  );
}

/** Build the API audience payload from the modal's local filter state (tri-state saved/website). */
function toAudience(f) {
  return {
    saved: f.which === 'saved' ? true : f.which === 'notsaved' ? false : null,
    hasWebsite: f.website === 'has' ? true : f.website === 'no' ? false : null,
    limit: f.limit ? Number(f.limit) : null,
  };
}

/**
 * Explain a "0 to send" preview so it's never a mystery. The auto-sender only sends a genuine
 * FIRST email, so it always skips leads with no email and leads we've already emailed. (Dragging
 * a card to "Contacted" by hand doesn't send anything, so such a lead is still sendable here.)
 */
function emptyReason(p) {
  if (p.withoutEmail > 0 && p.alreadyEmailed === 0) {
    return `The ${p.withoutEmail} matching business${p.withoutEmail === 1 ? '' : 'es'} ${p.withoutEmail === 1 ? 'has' : 'have'} no email — reach them by phone or WhatsApp from each lead instead.`;
  }
  if (p.alreadyEmailed > 0 && p.withoutEmail === 0) {
    return `You've already emailed every business matching these filters.`;
  }
  if (p.alreadyEmailed > 0 && p.withoutEmail > 0) {
    return `Nothing new to send: ${p.withoutEmail} ${p.withoutEmail === 1 ? 'has' : 'have'} no email, ${p.alreadyEmailed} already emailed.`;
  }
  return `No businesses match these filters — loosen them or run a search first.`;
}

const WHICH_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'saved', label: 'Saved' },
  { value: 'notsaved', label: 'Not saved' },
];
const WEBSITE_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'no', label: 'No website' },
  { value: 'has', label: 'Has website' },
];
const COUNT_OPTIONS = [10, 25, 50, 100, 200]; // 200 = the per-run max

/** A small segmented single-choice control. */
function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-lg border border-outline-variant overflow-hidden shrink-0">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 text-[12px] font-medium transition-colors ${
            value === o.value ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function BulkModal({ orgId, entitled, planName, onClose, onStarted }) {
  const [filters, setFilters] = useState({ which: 'all', website: 'any', limit: 25 });
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const set = (partial) => setFilters((prev) => ({ ...prev, ...partial }));

  // Re-price whenever the audience changes (debounced so typing in the limit box doesn't spam the API).
  const audienceKey = useMemo(
    () => JSON.stringify(toAudience(filters)),
    [filters],
  );
  useEffect(() => {
    let alive = true;
    setLoadingPreview(true);
    const t = setTimeout(() => {
      api.bulkPreview(orgId, toAudience(filters))
        .then((p) => { if (alive) { setPreview(p); setError(null); } })
        .catch(() => { if (alive) setError('Could not load the preview.'); })
        .finally(() => { if (alive) setLoadingPreview(false); });
    }, 350);
    return () => { alive = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, audienceKey]);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      onStarted(await api.startBulkSend(orgId, notify, toAudience(filters)));
    } catch (e) {
      setError(e.message || 'Could not start the auto-send.');
      setBusy(false);
    }
  }

  const noGmail = preview && !preview.gmailConnected;
  const nothing = preview && preview.eligible === 0;
  const lowBalance = preview && preview.balance < preview.estimatedCredits;
  const capped = preview && preview.matching > preview.eligible;

  // Portal to <body>: ancestors use transforms/backdrop-filters, which would otherwise trap position:fixed.
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div
        className="w-full max-w-md glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="material-symbols-outlined text-secondary text-[20px]">forward_to_inbox</span>
          <h3 className="text-[17px] font-bold">Auto-send outreach</h3>
        </div>
        <p className="text-[12px] text-outline mb-4">
          We audit + send a personalised first email — from your Gmail — to businesses awaiting outreach. Already-emailed and closed leads are skipped automatically.
        </p>

        {!entitled && (
          <div className="flex items-start gap-2.5 mb-4 px-3.5 py-3 rounded-xl border border-secondary/30 bg-secondary/10 text-secondary text-[13px]">
            <span className="material-symbols-outlined text-[18px] mt-px">workspace_premium</span>
            <span>
              Bulk auto-send is a <strong>Pro</strong> feature{planName ? ` (you're on ${planName})` : ''}. You can still send leads one-by-one from each lead, or upgrade to send in bulk.
            </span>
          </div>
        )}

        {/* Audience */}
        <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-on-surface">Which leads</span>
            <Segmented value={filters.which} onChange={(v) => set({ which: v })} options={WHICH_OPTIONS} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-medium text-on-surface">Web presence</span>
            <Segmented value={filters.website} onChange={(v) => set({ website: v })} options={WEBSITE_OPTIONS} />
          </div>
          <div className="pt-3 border-t border-outline-variant">
            <span className="text-[13px] font-medium text-on-surface">How many to send</span>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {COUNT_OPTIONS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => set({ limit: n })}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                    filters.limit === n
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
                  }`}
                >
                  {n === 200 ? 'Max' : n}
                </button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-outline">Auto-send emails from your Gmail. Leads with no email are skipped — reach those by phone/WhatsApp from the roster.</p>
        </div>

        {/* Preview */}
        {loadingPreview && !preview ? (
          <div className="py-8 flex justify-center">
            <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          </div>
        ) : preview ? (
          <>
            <div className={`mt-4 flex items-baseline justify-between ${loadingPreview ? 'opacity-50' : ''}`}>
              <div>
                <span className="text-[28px] font-extrabold text-on-surface leading-none">{preview.eligible}</span>
                <span className="text-[13px] text-on-surface-variant ml-2">will be emailed</span>
              </div>
              <span className="text-[12px] text-outline">≈ {preview.estimatedCredits} credits</span>
            </div>
            <p className="text-[12px] text-on-surface-variant mt-1.5 leading-relaxed">
              {capped
                ? `${preview.matching} have a usable email — sending to the first ${preview.eligible} (your cap). `
                : ''}
              Runs in the background; Gmail caps sends at ~40/day, so large batches finish over a couple of days.
            </p>
            {/* The common surprise: a big roster but few sendable. Auto-send is EMAIL-only, so spell it out. */}
            {!nothing && preview.withoutEmail > 0 && (
              <div className="mt-2 text-[12px] text-secondary bg-[rgba(255,198,92,0.1)] border border-[rgba(255,198,92,0.25)] rounded-lg px-3 py-2">
                <strong>{preview.withoutEmail}</strong> matching {preview.withoutEmail === 1 ? 'lead has' : 'leads have'} no email — auto-send only emails, so reach those by phone/WhatsApp from the roster.
              </div>
            )}
            {!nothing && preview.alreadyEmailed > 0 && (
              <p className="text-[12px] text-outline mt-1.5">Also skipping {preview.alreadyEmailed} you've already emailed.</p>
            )}
            {noGmail && <Warn>Connect your Gmail first (Profile → Email sending).</Warn>}
            {nothing && <Warn>{emptyReason(preview)}</Warn>}
            {lowBalance && !nothing && (
              <Warn>Your balance ({preview.balance}) is below the estimate — the run will pause when credits run out.</Warn>
            )}
            <label className="flex items-center gap-2 text-[13px] text-on-surface-variant mt-3 cursor-pointer select-none">
              <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="accent-[#6366F1]" />
              Email me when it's done
            </label>
            {error && <p className="text-[13px] text-error mt-3">{error}</p>}
            <div className="flex gap-2 justify-end mt-5">
              <button onClick={onClose} className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-on-surface">
                Cancel
              </button>
              <button
                onClick={start}
                disabled={busy || noGmail || nothing || !entitled || loadingPreview}
                title={!entitled ? 'Upgrade to Pro to use bulk auto-send' : undefined}
                className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {!entitled ? 'Pro feature' : busy ? 'Starting…' : `Send to ${preview.eligible}`}
              </button>
            </div>
          </>
        ) : (
          error && <p className="text-[13px] text-error mt-4">{error}</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Entry point + live progress for the background bulk auto-sender. Exposes an imperative
 * `open()` via ref so other surfaces can launch the audience modal. Pass `hideIdleCard`
 * to render only the modal + active/done states (no CTA card).
 */
const BulkSendPanel = forwardRef(function BulkSendPanel({ hideIdleCard = false, onComplete }, ref) {
  const { activeOrg, refreshCredits, hasFeature, subscription } = useSession();
  const orgId = activeOrg?.organizationId;
  const bulkEntitled = hasFeature('BULK');
  const [job, setJob] = useState(null);
  const [showModal, setShowModal] = useState(false);
  // Persist the dismissed "finished" job id so the banner stays gone across remounts/navigation
  // (it lives on the roster + pipeline pages, and the job stays DONE server-side).
  const [dismissedDoneId, setDismissedDoneId] = useState(() => {
    try { return localStorage.getItem('veloraa_bulk_dismissed'); } catch { return null; }
  });
  function dismissDone(id) {
    setDismissedDoneId(id);
    try { localStorage.setItem('veloraa_bulk_dismissed', id); } catch { /* ignore */ }
  }
  const timer = useRef(null);
  const prevActiveRef = useRef(false); // tracks active→finished transitions to refresh the page's data

  const openModal = () => setShowModal(true);
  useImperativeHandle(ref, () => ({ open: openModal }), []);

  async function refresh() {
    if (!orgId) return;
    try {
      setJob(await api.bulkStatus(orgId));
    } catch {
      /* ignore */
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId]);

  const status = job?.status;
  useEffect(() => {
    const active = status === 'RUNNING' || status === 'PAUSED';
    // When a run finishes (active → DONE), reload the page's data so the new sends/contacted
    // statuses show without a manual refresh.
    if (prevActiveRef.current && status === 'DONE') {
      refreshCredits?.();
      onComplete?.();
    }
    prevActiveRef.current = active;
    if (active && !timer.current) {
      timer.current = setInterval(() => {
        refresh();
        refreshCredits?.();
      }, 6000);
    } else if (!active && timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
    return () => {
      if (timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function cancel() {
    if (!orgId || !job) return;
    try {
      setJob(await api.cancelBulkSend(orgId, job.id));
    } catch {
      /* ignore */
    }
  }

  const active = status === 'RUNNING' || status === 'PAUSED';
  const done = status === 'DONE';
  const showDone = done && (job.sent > 0 || job.failed > 0 || job.skipped > 0) && dismissedDoneId !== job.id;
  const progressPct = job?.total ? Math.round(((job.sent + job.skipped + job.failed) / job.total) * 100) : 0;

  return (
    <>
      {!active && !hideIdleCard && (
        <div className="glass rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-secondary text-[22px]">forward_to_inbox</span>
            <div>
              <div className="text-[14px] font-semibold text-on-surface">Auto-send outreach to your roster</div>
              <div className="text-[12px] text-outline">
                Pick who to reach (saved, with a website, with a phone…) and how many — we audit + send a first email from your Gmail. ~2 credits each.
              </div>
            </div>
          </div>
          <button
            onClick={openModal}
            className="btn-primary px-5 py-2.5 rounded-full text-[12px] font-semibold uppercase tracking-widest inline-flex items-center gap-2 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">send</span> Auto-send
          </button>
        </div>
      )}

      {active && (
        <div className="glass rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-semibold text-on-surface inline-flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-primary animate-spin-slow">progress_activity</span>
              Auto-sending… {job.sent}/{job.total} sent
            </span>
            <button onClick={cancel} className="text-[11px] text-outline hover:text-error font-semibold uppercase tracking-wider">
              Cancel
            </button>
          </div>
          <div className="h-1.5 rounded-full bg-surface-container-high overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-tertiary transition-all" style={{ width: `${progressPct}%` }} />
          </div>
          <div className="flex items-center gap-4 mt-2 text-[11px] text-outline font-mono uppercase tracking-wider">
            <span>{job.sent} sent</span>
            <span>{job.skipped} skipped</span>
            <span>{job.failed} failed</span>
          </div>
          {status === 'PAUSED' && job.pauseReason && (
            <div className="text-[12px] text-secondary mt-2">{PAUSE_LABEL[job.pauseReason] || 'Paused.'}</div>
          )}
        </div>
      )}

      {showDone && (
        <div className="flex items-center gap-3 px-5 py-3 glass rounded-xl border border-[rgba(52,211,153,0.2)] text-success text-sm">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span className="text-on-surface flex-1">
            Auto-send finished — {job.sent} sent{job.skipped ? `, ${job.skipped} skipped` : ''}
            {job.failed ? `, ${job.failed} failed` : ''}.
          </span>
          <button
            onClick={() => dismissDone(job.id)}
            aria-label="Dismiss"
            title="Dismiss"
            className="-mr-1 w-7 h-7 flex items-center justify-center rounded-lg text-outline hover:text-on-surface hover:bg-surface-container-high transition shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {showModal && (
        <BulkModal
          orgId={orgId}
          entitled={bulkEntitled}
          planName={subscription?.planName}
          onClose={() => setShowModal(false)}
          onStarted={(j) => {
            setShowModal(false);
            setJob(j);
          }}
        />
      )}
    </>
  );
});

export default BulkSendPanel;
