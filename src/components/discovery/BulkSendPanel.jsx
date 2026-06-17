import { useEffect, useRef, useState } from 'react';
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

const STAGE_OPTIONS = [
  { value: '', label: 'Every un-contacted lead' },
  { value: 'NEW', label: 'New only' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'PROPOSAL_SENT', label: 'Proposal sent' },
  { value: 'WON', label: 'Won' },
  { value: 'LOST', label: 'Lost' },
];

function BulkModal({ orgId, initialStage, onClose, onStarted }) {
  const [preview, setPreview] = useState(null);
  const [notify, setNotify] = useState(true);
  const [stage, setStage] = useState(initialStage || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setPreview(null);
    api.bulkPreview(orgId, stage || undefined).then(setPreview).catch(() => setError('Could not load the preview.'));
  }, [orgId, stage]);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      onStarted(await api.startBulkSend(orgId, notify, stage || undefined));
    } catch (e) {
      setError(e.message || 'Could not start the auto-send.');
      setBusy(false);
    }
  }

  const noGmail = preview && !preview.gmailConnected;
  const nothing = preview && preview.eligible === 0;
  const lowBalance = preview && preview.balance < preview.estimatedCredits;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={onClose}>
      <div
        className="w-full max-w-md glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="material-symbols-outlined text-secondary text-[20px]">forward_to_inbox</span>
          <h3 className="text-[17px] font-bold">Auto-send outreach</h3>
        </div>

        <label className="block text-[11px] font-semibold uppercase tracking-widest text-outline mt-3 mb-1.5">Send to</label>
        <select
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-[13px] text-on-surface focus:border-primary outline-none"
        >
          {STAGE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        {!preview ? (
          <div className="py-8 flex justify-center">
            <span className="material-symbols-outlined animate-spin text-primary">progress_activity</span>
          </div>
        ) : (
          <>
            <p className="text-sm text-on-surface-variant my-3 leading-relaxed">
              We'll audit and email <strong>{preview.eligible}</strong> un-contacted lead{preview.eligible === 1 ? '' : 's'}{' '}
              from your Gmail — about <strong>{preview.estimatedCredits} credits</strong>. It runs in the background; Gmail
              caps sends at ~40/day, so large batches finish over a couple of days.
            </p>
            {noGmail && <Warn>Connect your Gmail first (Profile → Email sending).</Warn>}
            {nothing && <Warn>No contactable, un-contacted leads right now — run a search to find some.</Warn>}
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
                disabled={busy || noGmail || nothing}
                className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busy ? 'Starting…' : `Send to ${preview.eligible}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Entry point + live progress for the background bulk auto-sender. */
export default function BulkSendPanel({ initialStage = null }) {
  const { activeOrg, refreshCredits } = useSession();
  const orgId = activeOrg?.organizationId;
  const [job, setJob] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const timer = useRef(null);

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
  const progressPct = job?.total ? Math.round(((job.sent + job.skipped + job.failed) / job.total) * 100) : 0;

  return (
    <>
      {!active && (
        <div className="glass rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-secondary text-[22px]">forward_to_inbox</span>
            <div>
              <div className="text-[14px] font-semibold text-on-surface">Auto-send outreach to your roster</div>
              <div className="text-[12px] text-outline">
                We audit + email every un-contacted lead from your Gmail, in the background. ~2 credits each.
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowModal(true)}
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

      {done && job.sent > 0 && (
        <div className="flex items-center gap-3 px-5 py-3 glass rounded-xl border border-[rgba(52,211,153,0.2)] text-success text-sm">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span className="text-on-surface">
            Auto-send finished — {job.sent} sent{job.skipped ? `, ${job.skipped} skipped` : ''}
            {job.failed ? `, ${job.failed} failed` : ''}.
          </span>
        </div>
      )}

      {showModal && (
        <BulkModal
          orgId={orgId}
          initialStage={initialStage}
          onClose={() => setShowModal(false)}
          onStarted={(j) => {
            setShowModal(false);
            setJob(j);
          }}
        />
      )}
    </>
  );
}
