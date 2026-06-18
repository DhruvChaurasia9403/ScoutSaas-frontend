import { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * A themed confirm dialog — the in-app replacement for window.confirm(), so destructive
 * actions (removing leads, clearing the roster) match the product instead of a raw
 * browser chrome popup. Esc / backdrop / Cancel dismiss; Confirm runs the action.
 *
 * @param open        whether the dialog is visible
 * @param title       headline
 * @param message     body copy (string or node)
 * @param confirmLabel CTA label (default "Confirm")
 * @param danger      red, destructive styling for the CTA
 * @param busy        disables the CTA + shows a spinner while the action runs
 * @param icon        material-symbols name for the header glyph
 */
export default function ConfirmModal({
  open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel',
  danger = false, busy = false, icon, onConfirm, onClose,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const accent = danger ? 'text-error' : 'text-primary';
  const ring = danger ? 'bg-error/10' : 'bg-[rgba(99,102,241,0.1)]';

  // Portal to <body> so the overlay covers the whole viewport regardless of any
  // transform/backdrop-filter ancestor (which would otherwise contain position:fixed).
  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4 animate-fadeIn"
      onClick={() => !busy && onClose?.()}
    >
      <div
        className="w-full max-w-md glass-panel-elevated bg-surface-container-low border border-outline-variant rounded-2xl p-7"
        onClick={(e) => e.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-3.5">
          {icon && (
            <span className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${ring}`}>
              <span className={`material-symbols-outlined text-[22px] ${accent}`}>{icon}</span>
            </span>
          )}
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold text-on-surface">{title}</h3>
            {message && <div className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">{message}</div>}
          </div>
        </div>
        <div className="flex gap-2 justify-end mt-6">
          <button
            onClick={() => !busy && onClose?.()}
            disabled={busy}
            className="px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest glass-panel text-on-surface-variant hover:text-on-surface disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`px-6 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-widest inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all ${
              danger
                ? 'bg-error text-white hover:brightness-110'
                : 'btn-primary'
            }`}
          >
            {busy && <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
