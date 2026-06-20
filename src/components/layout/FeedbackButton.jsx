import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';

/** A "Send feedback" link + star-rating modal. Submissions are private (admin-only) for now. */
export default function FeedbackButton({ className = '' }) {
  const { activeOrg } = useSession();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  function reset() {
    setRating(0); setHover(0); setComment(''); setBusy(false); setDone(false); setError(null);
  }
  function close() { setOpen(false); reset(); }

  async function submit() {
    if (rating < 1) { setError('Pick a star rating first.'); return; }
    setBusy(true); setError(null);
    try {
      await api.submitFeedback(rating, comment.trim(), activeOrg?.organizationId);
      setDone(true);
    } catch (e) {
      setError(e.message || 'Could not send — please try again.');
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1 text-[11px] text-on-surface-variant hover:text-primary font-mono transition-colors ${className}`}
      >
        <span className="material-symbols-outlined text-[14px]">reviews</span>
        Send feedback
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={close}>
          <div className="w-full max-w-sm glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7" onClick={(e) => e.stopPropagation()}>
            {done ? (
              <div className="text-center py-4">
                <span className="material-symbols-outlined text-[42px] text-success mb-2">favorite</span>
                <h3 className="text-[17px] font-bold text-on-surface mb-1">Thank you!</h3>
                <p className="text-[13px] text-on-surface-variant mb-5">Your feedback helps shape what we build next.</p>
                <button onClick={close} className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest">Done</button>
              </div>
            ) : (
              <>
                <h3 className="text-[17px] font-bold text-on-surface mb-1">How's ScoutSaaS working for you?</h3>
                <p className="text-[12px] text-outline mb-4">Your rating + notes go straight to the team. Be honest — it helps.</p>

                <div className="flex justify-center gap-1.5 mb-4">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(n)}
                      aria-label={`${n} star${n === 1 ? '' : 's'}`}
                      className="transition-transform hover:scale-110"
                    >
                      <span className={`material-symbols-outlined text-[34px] ${(hover || rating) >= n ? 'icon-filled text-secondary' : 'text-outline'}`}>star</span>
                    </button>
                  ))}
                </div>

                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What's working well, or what would you change? (optional)"
                  rows={4}
                  maxLength={2000}
                  className="w-full bg-surface border border-outline-variant rounded-xl px-3 py-2.5 text-[13px] text-on-surface placeholder:text-outline outline-none focus:border-primary resize-y"
                />
                {error && <p className="text-[13px] text-error mt-2">{error}</p>}
                <div className="flex gap-2 justify-end mt-5">
                  <button onClick={close} className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-on-surface">Cancel</button>
                  <button onClick={submit} disabled={busy} className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">
                    {busy ? 'Sending…' : 'Send feedback'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
