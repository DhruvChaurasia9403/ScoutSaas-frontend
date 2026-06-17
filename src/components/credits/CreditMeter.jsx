import { GlowCard } from '../ui/index';

/**
 * Prominent, legible credit display. Credits are the product's "fuel", so this is
 * styled in the amber value-color with a capacity bar, a plain-language status, and
 * a one-tap top-up. Two layouts: `compact` for the sidebar, full for headers/panels.
 *
 * @param balance      spendable credits (null while loading)
 * @param target       the "comfortable" reference used for the bar fill (default 50)
 * @param lowThreshold below this, the meter warns (default 5)
 */
export default function CreditMeter({ balance, onBuy, target = 50, lowThreshold = 5, compact = false }) {
  const loading = balance == null;
  const value = loading ? 0 : balance;
  const pct = Math.max(0, Math.min(100, Math.round((value / target) * 100)));
  const empty = !loading && value <= 0;
  const low = !loading && value > 0 && value <= lowThreshold;

  const status = loading ? 'Loading…' : empty ? 'Out of credits' : low ? 'Running low' : 'Healthy';
  const statusColor = empty ? 'text-error' : low ? 'text-secondary' : 'text-success';
  const barColor = empty
    ? 'from-error to-error'
    : low
      ? 'from-[#FFB020] to-[#FF7A45]'
      : 'from-[#FFE2A6] via-[#FFC65C] to-[#FF9D3C]';

  if (compact) {
    return (
      <GlowCard className="rounded-2xl p-4 overflow-hidden">
        <div className="flex items-center justify-between relative z-[2]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined icon-filled text-secondary text-[18px]">bolt</span>
            <span className="font-mono text-[10px] text-outline uppercase tracking-widest">Credits</span>
          </div>
          <span className={`font-mono text-[9px] uppercase tracking-wider ${statusColor}`}>{status}</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5 relative z-[2]">
          <span className="text-[30px] font-extrabold leading-none text-gradient-amber tabular-nums">
            {loading ? '—' : value}
          </span>
          <span className="text-[11px] text-outline">{loading ? 'available' : `≈ ${value} AI actions`}</span>
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-surface-container-high overflow-hidden relative z-[2]">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-[width] duration-700`}
            style={{ width: `${loading ? 0 : Math.max(pct, value > 0 ? 6 : 0)}%` }}
          />
        </div>
        <button
          onClick={onBuy}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold
            uppercase tracking-widest bg-[rgba(255,198,92,0.12)] text-secondary border border-[rgba(255,198,92,0.25)]
            hover:bg-[rgba(255,198,92,0.2)] transition-colors relative z-[2]"
        >
          <span className="material-symbols-outlined text-[15px]">add</span>
          Buy credits
        </button>
      </GlowCard>
    );
  }

  return (
    <GlowCard className="rounded-2xl px-6 py-5 overflow-hidden min-w-[280px]">
      <div className="flex items-center justify-between relative z-[2]">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined icon-filled text-secondary">bolt</span>
          <span className="font-mono text-[11px] text-outline uppercase tracking-widest">Credit balance</span>
        </div>
        <span className={`font-mono text-[10px] uppercase tracking-wider ${statusColor}`}>{status}</span>
      </div>
      <div className="mt-2 flex items-end justify-between relative z-[2]">
        <div className="flex items-baseline gap-2">
          <span className="text-[44px] font-extrabold leading-none text-gradient-amber tabular-nums">
            {loading ? '—' : value}
          </span>
          <span className="text-sm text-outline">credits</span>
        </div>
        <button
          onClick={onBuy}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-widest
            bg-secondary text-on-secondary hover:brightness-110 shadow-glow-amber transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          Top up
        </button>
      </div>
      <div className="mt-4 h-2 rounded-full bg-surface-container-high overflow-hidden relative z-[2]">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-[width] duration-700`}
          style={{ width: `${loading ? 0 : Math.max(pct, value > 0 ? 6 : 0)}%` }}
        />
      </div>
    </GlowCard>
  );
}
