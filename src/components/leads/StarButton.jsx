import { useState } from 'react';
import { api } from '../../lib/api';
import { useSession } from '../../context/SessionContext';

/**
 * Toggles a lead into/out of the org's Saved bucket (the wishlist). Optimistic:
 * the parent owns the `saved` value and updates it via onToggled(next); this just
 * persists the change and reverts visually nothing (parent can refetch if it cares).
 */
export default function StarButton({ orgLeadId, saved, onToggled, size = 19, className = '' }) {
  const { activeOrg } = useSession();
  const [busy, setBusy] = useState(false);
  const orgId = activeOrg?.organizationId;

  async function toggle(e) {
    e?.stopPropagation();
    if (busy || !orgId) return;
    const next = !saved;
    setBusy(true);
    try {
      await api.setLeadSaved(orgId, orgLeadId, next);
      onToggled?.(next);
    } catch {
      /* leave state unchanged on failure */
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      title={saved ? 'Remove from Saved' : 'Save to bucket'}
      className={`inline-flex items-center justify-center rounded-full transition-colors active:scale-90
        ${saved ? 'text-secondary' : 'text-outline hover:text-secondary'} ${className}`}
      style={{ width: size + 15, height: size + 15 }}
    >
      <span
        className={`material-symbols-outlined ${busy ? 'animate-spin-slow' : ''} ${saved && !busy ? 'icon-filled' : ''}`}
        style={{ fontSize: size }}
      >
        {busy ? 'progress_activity' : saved ? 'bookmark' : 'bookmark_border'}
      </span>
    </button>
  );
}
