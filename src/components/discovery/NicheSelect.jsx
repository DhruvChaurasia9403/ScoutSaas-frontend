import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { Chip } from '../ui/index';

/**
 * Multi-select of target niches, fetched from the backend catalog. The user must
 * pick at least one before a run, so the engine never blasts an entire city.
 *
 * @param value    array of selected niche keys
 * @param onChange (keys[]) => void
 */
export default function NicheSelect({ value, onChange, disabled }) {
  const [catalog, setCatalog] = useState([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    api.listNiches()
      .then((list) => { if (alive) setCatalog(list || []); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, []);

  const selected = new Set(value);
  function toggle(key) {
    if (disabled) return;
    const next = new Set(selected);
    next.has(key) ? next.delete(key) : next.add(key);
    onChange([...next]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] text-outline uppercase tracking-widest flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-primary">interests</span>
          Target niches
          <span className="text-primary normal-case tracking-normal">
            {value.length > 0 ? `· ${value.length} selected` : '· pick at least one'}
          </span>
        </span>
        {value.length > 0 && (
          <button onClick={() => onChange([])} className="text-[11px] text-outline hover:text-on-surface font-mono uppercase tracking-wider transition-colors">
            Clear
          </button>
        )}
      </div>

      {error ? (
        <div className="text-sm text-error">Couldn’t load niches. Refresh and try again.</div>
      ) : catalog.length === 0 ? (
        <div className="flex gap-2 flex-wrap">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-9 w-28 rounded-full skeleton-pulse" />
          ))}
        </div>
      ) : (
        <div className="flex gap-2 flex-wrap">
          {catalog.map((n) => (
            <Chip key={n.key} active={selected.has(n.key)} icon={n.icon} onClick={() => toggle(n.key)}>
              {n.label}
            </Chip>
          ))}
        </div>
      )}
    </div>
  );
}
