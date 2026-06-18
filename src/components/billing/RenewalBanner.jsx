import { useState } from 'react';
import { useSession } from '../../context/SessionContext';

const DAY = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 3;

/**
 * Slim, dismissible heads-up shown across the app when the org's plan renews within
 * ~3 days — the monthly credit allowance resets then and unused credits don't roll over.
 * Reads the subscription straight from session context (kept fresh on tab focus), so it
 * mirrors the backend's 3-day email reminder. Dismissal is remembered per renewal date,
 * so it won't nag on every navigation but returns for the next cycle.
 */
export default function RenewalBanner() {
  const { subscription, credits } = useSession();
  const periodEnd = subscription?.currentPeriodEnd;
  const dismissKey = periodEnd ? `veloraa_renewal_dismissed_${periodEnd}` : null;
  const [dismissed, setDismissed] = useState(() => {
    try { return dismissKey ? localStorage.getItem(dismissKey) === '1' : false; } catch { return false; }
  });

  if (!periodEnd || dismissed) return null;
  const msLeft = new Date(periodEnd).getTime() - Date.now();
  if (Number.isNaN(msLeft) || msLeft < 0) return null;
  const daysLeft = Math.ceil(msLeft / DAY);
  if (daysLeft > WINDOW_DAYS) return null;

  const when = daysLeft <= 1 ? 'tomorrow' : `in ${daysLeft} days`;

  function dismiss() {
    setDismissed(true);
    try { if (dismissKey) localStorage.setItem(dismissKey, '1'); } catch { /* ignore */ }
  }

  return (
    <div className="shrink-0 flex items-center gap-3 px-4 sm:px-6 py-2.5 bg-secondary/10 border-b border-secondary/25 text-secondary text-[13px]">
      <span className="material-symbols-outlined text-[18px] shrink-0">autorenew</span>
      <span className="min-w-0">
        Your <strong>{subscription?.planName || 'plan'}</strong> credits renew {when}
        {credits != null ? <> — <strong>{credits.toLocaleString()}</strong> left this cycle</> : null}.
        <span className="hidden sm:inline"> Unused credits don't roll over, so use them before they reset.</span>
      </span>
      <button onClick={dismiss} title="Dismiss" className="ml-auto shrink-0 text-on-surface-variant hover:text-on-surface">
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </div>
  );
}
