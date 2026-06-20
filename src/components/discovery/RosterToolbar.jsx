import { useEffect, useRef, useState } from 'react';

/** A single tri-state contact filter pill: off (null) ↔ on (true → "has this channel"). */
function FilterPill({ active, icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-all ${
        active
          ? 'bg-[rgba(99,102,241,0.14)] text-primary border-[rgba(99,102,241,0.4)] shadow-[0_0_14px_rgba(99,102,241,0.18)]'
          : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface'
      }`}
    >
      <span className={`material-symbols-outlined text-[15px] ${active ? 'icon-filled' : ''}`}>{active ? 'check' : icon}</span>
      {label}
    </button>
  );
}

/**
 * The roster's filter + management bar. Two zones:
 *  - Filters: contact-channel pills (email / phone / website) + a debounced city search.
 *  - Actions: export the Saved shortlist (PDF), clear unsaved, empty the roster — and,
 *    when rows are selected, a contextual selection bar to remove just those.
 */
export default function RosterToolbar({
  filters, setFilter, clearFilters,
  selectedCount, onDeleteSelected, onClearSelection,
  onDeleteUnsaved, onDeleteAll, onExport, exporting, total,
}) {
  const [cityDraft, setCityDraft] = useState(filters.city || '');
  const debounce = useRef(0);

  // Keep the draft in sync when filters are cleared elsewhere (e.g. after a new run).
  useEffect(() => { setCityDraft(filters.city || ''); }, [filters.city]);

  function onCityChange(v) {
    setCityDraft(v);
    clearTimeout(debounce.current);
    debounce.current = setTimeout(() => setFilter('city', v.trim() || null), 400);
  }

  const toggle = (key) => setFilter(key, filters[key] ? null : true);
  // "No website" is a distinct filter value (hasWebsite === false), so it toggles separately.
  const toggleNoWebsite = () => setFilter('hasWebsite', filters.hasWebsite === false ? null : false);
  const anyFilter = filters.stage || filters.hasEmail || filters.hasPhone || filters.hasWebsite != null || filters.city;

  if (selectedCount > 0) {
    // Contextual selection bar — takes over the toolbar while rows are picked.
    return (
      <div className="px-5 sm:px-6 py-3 border-b border-outline-variant bg-[rgba(99,102,241,0.06)] flex items-center gap-3 flex-wrap">
        <span className="text-[13px] font-semibold text-primary inline-flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          {selectedCount} selected
        </span>
        <button
          onClick={onDeleteSelected}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold border border-error/30 text-error hover:bg-error/10 transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">delete</span> Remove selected
        </button>
        <button onClick={onClearSelection} className="ml-auto text-[12px] font-semibold text-on-surface-variant hover:text-on-surface">
          Clear selection
        </button>
      </div>
    );
  }

  return (
    <div className="px-5 sm:px-6 py-3 border-b border-outline-variant flex items-center gap-x-3 gap-y-2.5 flex-wrap">
      {/* Filters */}
      <span className="text-[11px] font-mono uppercase tracking-wider text-outline mr-0.5">Filter</span>
      <FilterPill active={filters.hasWebsite === false} icon="public_off" label="No website" onClick={toggleNoWebsite} />
      <FilterPill active={!!filters.hasEmail} icon="mail" label="Has gmail" onClick={() => toggle('hasEmail')} />
      <FilterPill active={!!filters.hasPhone} icon="call" label="Has phone" onClick={() => toggle('hasPhone')} />

      <div className="relative">
        <span className="material-symbols-outlined text-[16px] text-outline absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">location_on</span>
        <input
          value={cityDraft}
          onChange={(e) => onCityChange(e.target.value)}
          placeholder="City…"
          className="w-[130px] bg-surface-container border border-outline-variant rounded-full pl-8 pr-3 py-1.5 text-[12px] text-on-surface placeholder:text-outline focus:border-primary outline-none"
        />
      </div>

      {anyFilter && (
        <button onClick={clearFilters} className="text-[12px] font-semibold text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1">
          <span className="material-symbols-outlined text-[15px]">close</span> Clear
        </button>
      )}

      {/* Management actions */}
      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={onExport}
          disabled={exporting}
          title="Export your Saved shortlist (with contacts) as a PDF"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-primary transition-all disabled:opacity-50"
        >
          <span className={`material-symbols-outlined text-[16px] ${exporting ? 'animate-spin' : ''}`}>{exporting ? 'progress_activity' : 'picture_as_pdf'}</span>
          Export saved
        </button>
        {total > 0 && (
          <div className="inline-flex rounded-full border border-outline-variant overflow-hidden">
            <button
              onClick={onDeleteUnsaved}
              title="Remove every lead you haven't starred"
              className="px-3 py-1.5 text-[12px] font-semibold text-on-surface-variant hover:bg-error/10 hover:text-error transition-all"
            >
              Clear unsaved
            </button>
            <button
              onClick={onDeleteAll}
              title="Empty the entire roster"
              className="px-2.5 py-1.5 border-l border-outline-variant text-error/80 hover:bg-error/10 hover:text-error transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">delete_forever</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
