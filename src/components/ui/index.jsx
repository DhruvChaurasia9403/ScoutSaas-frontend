// ── Badge ────────────────────────────────────────────────────────────────────
const BADGE_STYLES = {
  SaaS: 'bg-[rgba(192,193,255,0.1)] text-primary border-[rgba(192,193,255,0.2)]',
  Fintech: 'bg-[rgba(255,255,255,0.1)] text-on-surface border-[rgba(255,255,255,0.2)]',
  default: 'bg-[rgba(175,141,17,0.1)] text-secondary border-[rgba(175,141,17,0.2)]',
};

export function IndustryBadge({ industry }) {
  const style = BADGE_STYLES[industry] || BADGE_STYLES.default;
  const dotColor =
    industry === 'SaaS' ? 'bg-primary' : industry === 'Fintech' ? 'bg-on-surface' : 'bg-secondary';
  return (
    <span
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-mono border ${style}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      {industry}
    </span>
  );
}

// ── Status Badge ─────────────────────────────────────────────────────────────
const STATUS_STYLES = {
  interested: 'bg-[rgba(175,141,17,0.15)] text-secondary border-[rgba(175,141,17,0.3)]',
  meeting: 'bg-[rgba(192,193,255,0.1)] text-primary border-[rgba(192,193,255,0.2)]',
  followup: 'bg-[rgba(147,0,10,0.15)] text-error border-[rgba(147,0,10,0.3)]',
  pending: 'bg-[rgba(255,255,255,0.05)] text-on-surface-variant border-[rgba(255,255,255,0.1)]',
};

export function StatusBadge({ status, label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded border font-mono text-[10px] uppercase tracking-wider ${style}`}>
      {label}
    </span>
  );
}

// ── Stage Badge ───────────────────────────────────────────────────────────────
const STAGE_STYLES = {
  NEW: 'bg-[rgba(255,255,255,0.06)] text-on-surface-variant border-[rgba(255,255,255,0.12)]',
  CONTACTED: 'bg-[rgba(192,193,255,0.1)] text-primary border-[rgba(192,193,255,0.2)]',
  QUALIFIED: 'bg-[rgba(192,193,255,0.18)] text-primary border-[rgba(192,193,255,0.3)]',
  PROPOSAL_SENT: 'bg-[rgba(233,195,73,0.12)] text-secondary border-[rgba(233,195,73,0.25)]',
  WON: 'bg-[rgba(73,222,128,0.12)] text-[#49de80] border-[rgba(73,222,128,0.25)]',
  LOST: 'bg-[rgba(255,180,171,0.12)] text-error border-[rgba(255,180,171,0.25)]',
};
const STAGE_LABELS = {
  NEW: 'New', CONTACTED: 'Contacted', QUALIFIED: 'Qualified',
  PROPOSAL_SENT: 'Proposal', WON: 'Won', LOST: 'Lost',
};

export function StageBadge({ stage }) {
  const style = STAGE_STYLES[stage] || STAGE_STYLES.NEW;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-wider ${style}`}>
      {STAGE_LABELS[stage] || stage}
    </span>
  );
}

// ── Contact Icon ──────────────────────────────────────────────────────────────
export function ContactIcon({ icon, active, title }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-opacity ${
        active
          ? 'bg-[rgba(233,195,73,0.1)] text-secondary border-[rgba(233,195,73,0.2)]'
          : 'bg-[rgba(255,255,255,0.05)] text-outline border-[rgba(255,255,255,0.1)] opacity-40'
      }`}
    >
      <span className="material-symbols-outlined text-[16px]">{icon}</span>
    </span>
  );
}

// ── Skeleton Row ──────────────────────────────────────────────────────────────
export function SkeletonRow() {
  return (
    <tr className="border-b border-[rgba(255,255,255,0.03)]">
      {[200, 120, 140, 90, 80, 70].map((w, i) => (
        <td key={i} className="px-6 py-5">
          <div className={`h-4 rounded skeleton-pulse`} style={{ width: w }} />
          {i === 0 && <div className="h-3 rounded skeleton-pulse mt-2" style={{ width: 80 }} />}
        </td>
      ))}
    </tr>
  );
}

// ── Metric Card ───────────────────────────────────────────────────────────────
export function MetricCard({ label, value, icon, accentColor = 'primary', sub, subIcon }) {
  const glowColor = accentColor === 'secondary' ? 'bg-secondary' : 'bg-primary';
  const textColor = accentColor === 'secondary' ? 'text-secondary' : 'text-primary';
  const borderHover = accentColor === 'secondary' ? 'hover:border-secondary' : 'hover:border-primary';
  return (
    <div className={`glass-panel rounded-xl p-6 relative overflow-hidden group transition-colors ${borderHover}`}>
      <div className={`absolute top-0 right-0 w-32 h-32 ${glowColor} blur-[50px] opacity-10 group-hover:opacity-20 transition-opacity rounded-full`} />
      <div className="flex justify-between items-start mb-4">
        <span className="font-mono text-[11px] text-outline uppercase tracking-wider">{label}</span>
        <span className={`material-symbols-outlined ${textColor}`}>{icon}</span>
      </div>
      <div className="text-[42px] font-bold leading-none text-gradient">{value}</div>
      {sub && (
        <div className="mt-2 text-sm text-outline flex items-center gap-1">
          {subIcon && (
            <span className={`material-symbols-outlined text-[16px] ${textColor}`}>{subIcon}</span>
          )}
          <span className={subIcon ? textColor : ''}>{sub}</span>
        </div>
      )}
    </div>
  );
}
