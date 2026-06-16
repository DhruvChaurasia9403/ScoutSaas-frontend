import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';

/**
 * Debounced, abortable city autocomplete. Typing fetches suggestions from the
 * backend (which proxies + caches Nominatim); in-flight requests are aborted when
 * the query changes, and queries under 2 chars never hit the network — so the API
 * is protected even under fast typing.
 *
 * @param value    current city text (controlled)
 * @param onChange (text) => void   — free typing
 * @param onSelect (suggestion) => void — picked a place {city,state,country,...}
 * @param onEnter  () => void        — Enter with no open suggestion (e.g. run search)
 */
export default function PlaceAutocomplete({ value, onChange, onSelect, onEnter, disabled, placeholder }) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const abortRef = useRef(null);
  const skipNextRef = useRef(false);
  const rootRef = useRef(null);

  useEffect(() => {
    const q = (value || '').trim();
    if (skipNextRef.current) { skipNextRef.current = false; return; }
    if (q.length < 2) { setSuggestions([]); setOpen(false); setLoading(false); return undefined; }
    setLoading(true);
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const results = await api.geoAutocomplete(q, controller.signal);
        setSuggestions(results || []);
        setOpen(true);
        setActive(-1);
      } catch (e) {
        if (e.name !== 'AbortError') setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [value]);

  useEffect(() => {
    function onDocClick(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  function choose(s) {
    skipNextRef.current = true; // setting value below shouldn't re-trigger a fetch
    onChange(s.city);
    onSelect?.(s);
    setOpen(false);
    setSuggestions([]);
  }

  function onKeyDown(e) {
    if (open && suggestions.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, suggestions.length - 1)); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); return; }
      if (e.key === 'Enter') {
        if (active >= 0) { e.preventDefault(); choose(suggestions[active]); return; }
      }
      if (e.key === 'Escape') { setOpen(false); return; }
    }
    if (e.key === 'Enter') onEnter?.();
  }

  return (
    <div ref={rootRef} className="relative flex-1">
      <div className="glass rounded-full flex items-center px-6 py-4 transition-all focus-within:border-primary focus-within:shadow-glow">
        <span className="material-symbols-outlined text-outline mr-3">location_on</span>
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => suggestions.length && setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder || 'Search a city… (e.g. Pune, Amsterdam)'}
          className="bg-transparent border-none outline-none text-on-surface placeholder:text-outline w-full text-[15px] focus:ring-0"
          autoComplete="off"
          spellCheck="false"
        />
        {loading && <span className="material-symbols-outlined text-outline text-[18px] animate-spin-slow">progress_activity</span>}
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-[70] mt-2 left-0 right-0 bg-surface-container-low border border-outline-variant rounded-2xl overflow-hidden py-1.5 max-h-72 overflow-y-auto shadow-[0_24px_60px_rgba(20,20,20,0.15)] animate-fadeIn">
          {suggestions.map((s, i) => (
            <li key={`${s.label}-${i}`}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(s)}
                className={`w-full flex items-center gap-3 px-5 py-2.5 text-left transition-colors ${
                  i === active ? 'bg-surface-container-high' : 'hover:bg-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[18px] text-primary">location_city</span>
                <div className="min-w-0">
                  <div className="text-[14px] text-on-surface font-medium truncate">{s.city}</div>
                  <div className="text-[11px] text-outline truncate">{s.label}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
