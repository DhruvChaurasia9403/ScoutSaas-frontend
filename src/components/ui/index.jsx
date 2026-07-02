import { Component } from 'react';
import { nicheMeta, NICHE_TONES } from '../../lib/niche';

// ── GlowCard — now a flat card (Sendzy retheme) ───────────────────────────────
// The cursor-tracking glow ring is retired; this is a plain hairline surface.
// The component name + API are kept so every call site keeps working.
export function GlowCard({ as: Tag = 'div', className = '', children, ...props }) {
  return (
    <Tag className={`glass ${className}`} {...props}>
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

// ── Button — compact, sharp, sentence-case (Sendzy essence) ───────────────────
const BTN_SIZES = {
  sm: 'h-7 px-3 text-[12px]',
  md: 'h-9 px-4 text-[13px]',
  lg: 'h-10 px-6 text-[14px]',
};
const BTN_VARIANTS = {
  primary: 'btn-primary',
  amber: 'bg-secondary text-on-secondary hover:brightness-110',
  outline: 'border border-outline-variant text-on-surface hover:bg-surface-container-high',
  ghost: 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
};

export function Button({ variant = 'primary', size = 'md', loading = false, icon, iconRight, children, className = '', disabled, ...props }) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium rounded-md transition-colors select-none
        disabled:opacity-45 disabled:cursor-not-allowed ${BTN_SIZES[size]} ${BTN_VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading
        ? <span className="material-symbols-outlined text-[16px] animate-spin-slow">progress_activity</span>
        : icon && <span className="material-symbols-outlined text-[16px]">{icon}</span>}
      {children}
      {iconRight && !loading && <span className="material-symbols-outlined text-[15px]">{iconRight}</span>}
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

// ── Chip (selectable, e.g. niches) — compact rectangle, no glow ───────────────
export function Chip({ active, icon, children, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12.5px] font-medium border transition-colors
        ${active
          ? 'bg-primary/10 text-primary border-primary/40'
          : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface'}
        ${className}`}
    >
      {icon && <span className={`material-symbols-outlined text-[15px] ${active ? 'icon-filled' : ''}`}>{icon}</span>}
      {children}
      {active && <span className="material-symbols-outlined text-[13px]">check</span>}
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
          className="w-7 h-7 rounded-md border border-outline-variant bg-surface flex items-center justify-center text-on-surface-variant
            hover:text-on-surface hover:bg-surface-container-high disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">chevron_left</span>
        </button>
        <button
          onClick={() => onPage(page + 1)}
          disabled={page >= totalPages - 1}
          className="w-7 h-7 rounded-md border border-outline-variant bg-surface flex items-center justify-center text-on-surface-variant
            hover:text-on-surface hover:bg-surface-container-high disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]">chevron_right</span>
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
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-semibold border ${NICHE_TONES[meta.tone]} ${className}`}>
      <span className="material-symbols-outlined text-[13px] leading-none">{meta.icon}</span>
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
    <span className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-[10px] uppercase tracking-wider ${style}`}>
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
      className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors ${
        active
          ? 'bg-[rgba(52,211,153,0.12)] text-success border-[rgba(52,211,153,0.28)]'
          : 'bg-surface-container text-outline border-outline-variant opacity-40'
      }`}
    >
      <span className="material-symbols-outlined text-[15px]">{icon}</span>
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

// ── Metric card — flat, compact, solid value (no gradient text) ───────────────
export function MetricCard({ label, value, icon, accentColor = 'primary', sub, subIcon }) {
  const textColor = accentColor === 'secondary' ? 'text-secondary' : accentColor === 'success' ? 'text-success' : 'text-primary';
  return (
    <GlowCard className="rounded-lg p-5 overflow-hidden">
      <div className="flex justify-between items-start mb-3">
        <span className="font-mono text-[10.5px] text-outline uppercase tracking-wider">{label}</span>
        <span className={`material-symbols-outlined text-[20px] ${textColor}`}>{icon}</span>
      </div>
      <div className="text-[30px] font-bold leading-none text-on-surface tabular-nums">{value}</div>
      {sub && (
        <div className="mt-2 text-[12.5px] text-outline flex items-center gap-1">
          {subIcon && <span className={`material-symbols-outlined text-[15px] ${textColor}`}>{subIcon}</span>}
          <span className={subIcon ? textColor : ''}>{sub}</span>
        </div>
      )}
    </GlowCard>
  );
}
