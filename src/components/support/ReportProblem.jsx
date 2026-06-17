import { useState } from 'react';
import { useSession } from '../../context/SessionContext';
import { api } from '../../lib/api';

const FIELD =
  'w-full bg-surface-container border border-outline-variant rounded-xl px-4 py-3 text-[14px] text-on-surface ' +
  'placeholder:text-outline outline-none focus:border-[rgba(166,168,255,0.55)] focus:ring-0 transition-colors';

/** Floating "report a problem" button → modal. Submits a ticket (which emails the operator). */
export default function ReportProblem() {
  const { activeOrg } = useSession();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  function close() {
    setOpen(false);
    setDone(false);
    setError(null);
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createTicket({
        subject,
        description,
        pageUrl: window.location.href,
        organizationId: activeOrg?.organizationId,
      });
      setDone(true);
      setSubject('');
      setDescription('');
    } catch (err) {
      setError(err.message || 'Could not submit. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title="Report a problem"
        className="fixed bottom-5 right-5 z-[60] w-12 h-12 rounded-full glass-strong border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:scale-105 transition-all shadow-[0_8px_30px_rgba(20,20,20,0.15)]"
      >
        <span className="material-symbols-outlined">bug_report</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4" onClick={close}>
          <div
            className="w-full max-w-md glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7"
            onClick={(e) => e.stopPropagation()}
          >
            {done ? (
              <div className="text-center py-4">
                <span className="material-symbols-outlined text-[40px] text-success">check_circle</span>
                <h3 className="text-[17px] font-bold mt-2">Thanks — we're on it</h3>
                <p className="text-sm text-on-surface-variant mt-1">Your report was sent to our team.</p>
                <button onClick={close} className="btn-primary mt-5 px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest">
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="material-symbols-outlined text-primary text-[20px]">bug_report</span>
                  <h3 className="text-[17px] font-bold">Report a problem</h3>
                </div>
                <p className="text-sm text-outline mb-4">Tell us what broke — it goes straight to our team.</p>
                <div className="flex flex-col gap-3">
                  <input
                    className={FIELD}
                    placeholder="Subject (e.g. 'Run button does nothing')"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                    maxLength={200}
                  />
                  <textarea
                    className={`${FIELD} min-h-[120px] resize-y`}
                    placeholder="What happened? What did you expect to happen?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                  />
                  {error && <p className="text-[13px] text-error">{error}</p>}
                  <div className="flex gap-2 justify-end mt-1">
                    <button type="button" onClick={close} className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-on-surface">
                      Cancel
                    </button>
                    <button type="submit" disabled={busy} className="btn-primary px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest disabled:opacity-40">
                      {busy ? 'Sending…' : 'Send report'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
