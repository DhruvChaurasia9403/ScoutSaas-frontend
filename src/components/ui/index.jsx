import { Component, useRef } from 'react';
import { nicheMeta, NICHE_TONES } from '../../lib/niche';

// ── GlowCard — cursor-proximity glow ──────────────────────────────────────────
// A glass surface that reveals a soft iris glow + gradient ring tracking the cursor
// within a radius. Pure CSS-variable updates on pointer move (no re-renders).
export function GlowCard({ as: Tag = 'div', className = '', children, onPointerMove, onPointerEnter, onPointerLeave, ...props }) {
  const ref = useRef(null);
  const rafRef = useRef(0);
  const posRef = useRef({ x: 0, y: 0 });
  // rAF-throttle the CSS-var writes: pointermove fires far faster than the screen
  // refreshes, and each write repaints the glow gradient. Coalescing to one write per
  // frame removes the paint storm (the prior cause of jitter while moving the mouse).
  function handleMove(e) {
    posRef.current = { x: e.clientX, y: e.clientY };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${posRef.current.x - r.left}px`);
        el.style.setProperty('--my', `${posRef.current.y - r.top}px`);
      });
    }
    onPointerMove?.(e);
  }
  function handleEnter(e) { ref.current?.style.setProperty('--glow', '1'); onPointerEnter?.(e); }
  function handleLeave(e) { ref.current?.style.setProperty('--glow', '0'); onPointerLeave?.(e); }
  return (
    <Tag
      ref={ref}
      onPointerMove={handleMove}
      onPointerEnter={handleEnter}
      onPointerLeave={handleLeave}
      className={`glow-card glass ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

// ── ErrorBoundary — renders a fallback instead of crashing the tree ───────────
// Used to isolate the lazy WebGL hero so a GPU/three.js failure degrades gracefully.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}

// ── Button ────────────────────────────────────────────────────────────────────
const BTN_SIZES = {
  sm: 'px-4 py-2 text-[11px]',
  md: 'px-5 py-2.5 text-[12px]',
  lg: 'px-8 py-4 text-[13px]',
};
const BTN_VARIANTS = {
  primary: 'btn-primary uppercase tracking-widest',
  amber: 'bg-secondary text-on-secondary hover:brightness-110 uppercase tracking-widest shadow-glow-amber',
  outline: 'border border-outline-variant text-on-surface hover:bg-surface-container-high uppercase tracking-widest',
  ghost: 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
};

export function Button({ variant = 'primary', size = 'md', loading = false, icon, iconRight, children, className = '', disabled, ...props }) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold rounded-full transition-all select-none
        disabled:opacity-45 disabled:cursor-not-allowed ${BTN_SIZES[size]} ${BTN_VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading
        ? <span className="material-symbols-outlined text-[18px] animate-spin-slow">progress_activity</span>
        : icon && <span className="material-symbols-outlined text-[18px]">{icon}</span>}
      {children}
      {iconRight && !loading && <span className="material-symbols-outlined text-[16px]">{iconRight}</span>}
    </button>
  );
}

// ── Spinner ─────────────────────────────────────────────────────────────────
export function Spinner({ size = 36, className = '' }) {
  return (
    <span className={`material-symbols-outlined animate-spin-slow text-primary ${className}`} style={{ fontSize: size }}>
      progress_activity
    </span>
  );
}

// ── Chip (selectable, e.g. niches) ────────────────────────────────────────────
export function Chip({ active, icon, children, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-[13px] font-medium border transition-all
        ${active
          ? 'bg-[rgba(99,102,241,0.16)] text-primary border-[rgba(166,168,255,0.5)] shadow-[0_0_18px_rgba(99,102,241,0.25)]'
          : 'bg-surface-container text-on-surface-variant border-outline-variant hover:border-outline-variant hover:text-on-surface'}
        ${className}`}
    >
      {icon && <span className={`material-symbols-outlined text-[16px] ${active ? 'icon-filled' : ''}`}>{icon}</span>}
      {children}
      {active && <span className="material-symbols-outlined text-[14px]">check</span>}
    </button>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────
export function Pagination({ page, totalPages, total, onPage, label = 'leads' }) {
  if (!totalPages || totalPages <= 1) {
    return total != null ? (
      <div className="text-[11px] font-mono text-outline uppercase tracking-wider">{total} {label}</div>
    ) : null;
  }
  return (
    <div className="flex items-center gap-3 text-[12px]">
      <span className="font-mono text-[11px] text-outline uppercase tracking-wider">
        {total != null ? `${total} ${label} · ` : ''}page {page + 1}/{totalPages}
      </span>
      <div className="flex gap-1">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page <= 0}
          className="w-8 h-8 rounded-lg glass flex items-center justify-center text-on-surface-variant
            hover:text-on-surface hover:bg-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
        </button>
        <button
          onClick={() => onPage(page + 1)}
          disabled={page >= totalPages - 1}
          className="w-8 h-8 rounded-lg glass flex items-center justify-center text-on-surface-variant
            hover:text-on-surface hover:bg-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
        </button>
      </div>
    </div>
  );
}

// ── EmptyState ────────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, children }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <span className="material-symbols-outlined text-[48px] text-outline opacity-30">{icon}</span>
      <p className="text-on-surface font-semibold">{title}</p>
      {children && <p className="text-sm text-outline max-w-sm">{children}</p>}
    </div>
  );
}

// ── Niche / industry badge ────────────────────────────────────────────────────
// A polished, icon-led chip resolved from the raw OSM category (see lib/niche.js):
// title-cased label, category icon, and a colour tone — never a raw "fast_food" tag.
export function IndustryBadge({ industry, className = '' }) {
  const meta = nicheMeta(industry);
  return (
    <span className={`inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full text-[11px] font-semibold border ${NICHE_TONES[meta.tone]} ${className}`}>
      <span className="material-symbols-outlined text-[14px] leading-none">{meta.icon}</span>
      {meta.label}
    </span>
  );
}

const STAGE_STYLES = {
  NEW: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
  CONTACTED: 'bg-[rgba(166,168,255,0.12)] text-primary border-[rgba(166,168,255,0.22)]',
  QUALIFIED: 'bg-[rgba(34,211,238,0.12)] text-tertiary border-[rgba(34,211,238,0.25)]',
  PROPOSAL_SENT: 'bg-[rgba(255,198,92,0.12)] text-secondary border-[rgba(255,198,92,0.25)]',
  WON: 'bg-[rgba(52,211,153,0.14)] text-success border-[rgba(52,211,153,0.3)]',
  LOST: 'bg-[rgba(255,138,138,0.12)] text-error border-[rgba(255,138,138,0.25)]',
};
const STAGE_LABELS = { NEW: 'New', CONTACTED: 'Contacted', QUALIFIED: 'Qualified', PROPOSAL_SENT: 'Proposal', WON: 'Won', LOST: 'Lost' };
export function StageBadge({ stage }) {
  const style = STAGE_STYLES[stage] || STAGE_STYLES.NEW;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-wider ${style}`}>
      {STAGE_LABELS[stage] || stage}
    </span>
  );
}

// Outreach thread status (DRAFT / SENT / FAILED / REPLIED) + legacy lowercase keys.
const STATUS_STYLES = {
  DRAFT: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
  SENT: 'bg-[rgba(166,168,255,0.12)] text-primary border-[rgba(166,168,255,0.22)]',
  REPLIED: 'bg-[rgba(52,211,153,0.14)] text-success border-[rgba(52,211,153,0.3)]',
  FAILED: 'bg-[rgba(255,138,138,0.12)] text-error border-[rgba(255,138,138,0.25)]',
  BOUNCED: 'bg-[rgba(255,138,138,0.12)] text-error border-[rgba(255,138,138,0.25)]',
  interested: 'bg-[rgba(255,198,92,0.14)] text-secondary border-[rgba(255,198,92,0.3)]',
  meeting: 'bg-[rgba(166,168,255,0.12)] text-primary border-[rgba(166,168,255,0.22)]',
  followup: 'bg-[rgba(255,138,138,0.14)] text-error border-[rgba(255,138,138,0.3)]',
  pending: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
};
const STATUS_LABELS = { DRAFT: 'Draft', SENT: 'Sent', REPLIED: 'Replied', FAILED: 'Failed', BOUNCED: 'Bounced' };
export function StatusBadge({ status, label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-md border font-mono text-[10px] uppercase tracking-wider ${style}`}>
      {label || STATUS_LABELS[status] || status}
    </span>
  );
}

// ── Contact channel icon ──────────────────────────────────────────────────────
export function ContactIcon({ icon, active, title }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-all ${
        active
          ? 'bg-[rgba(52,211,153,0.12)] text-success border-[rgba(52,211,153,0.28)]'
          : 'bg-surface-container text-outline border-outline-variant opacity-40'
      }`}
    >
      <span className="material-symbols-outlined text-[16px]">{icon}</span>
    </span>
  );
}

// ── Skeleton row ──────────────────────────────────────────────────────────────
export function SkeletonRow({ cols = [220, 130, 150, 90, 90, 80] }) {
  return (
    <tr className="border-b border-outline-variant">
      {cols.map((w, i) => (
        <td key={i} className="px-6 py-5">
          <div className="h-4 rounded skeleton-pulse" style={{ width: w }} />
          {i === 0 && <div className="h-3 rounded skeleton-pulse mt-2" style={{ width: 90 }} />}
        </td>
      ))}
    </tr>
  );
}

// ── Metric card (cursor-glow) ─────────────────────────────────────────────────
export function MetricCard({ label, value, icon, accentColor = 'primary', sub, subIcon }) {
  const textColor = accentColor === 'secondary' ? 'text-secondary' : accentColor === 'success' ? 'text-success' : 'text-primary';
  return (
    <GlowCard className="rounded-2xl p-6 overflow-hidden">
      <div className="flex justify-between items-start mb-4 relative z-[2]">
        <span className="font-mono text-[11px] text-outline uppercase tracking-wider">{label}</span>
        <span className={`material-symbols-outlined ${textColor}`}>{icon}</span>
      </div>
      <div className="text-[42px] font-extrabold leading-none text-gradient relative z-[2]">{value}</div>
      {sub && (
        <div className="mt-2 text-sm text-outline flex items-center gap-1 relative z-[2]">
          {subIcon && <span className={`material-symbols-outlined text-[16px] ${textColor}`}>{subIcon}</span>}
          <span className={subIcon ? textColor : ''}>{sub}</span>
        </div>
      )}
    </GlowCard>
  );
}
