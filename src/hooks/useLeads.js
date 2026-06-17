import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useSession } from '../context/SessionContext';

const PAGE_SIZE = 20;

/** No filters active — a fresh, unfiltered roster view. */
export const EMPTY_FILTERS = { stage: null, hasEmail: null, hasPhone: null, hasWebsite: null, city: null };

/** Maps a backend LeadView onto the shape the table + drawer expect. */
export function mapLead(view) {
  return {
    id: view.orgLeadId,
    orgLeadId: view.orgLeadId,
    leadId: view.leadId,
    companyName: view.name,
    industry: view.category || 'Unknown',
    address: view.address || view.city || '—',
    city: view.city,
    country: view.country,
    email: view.email || '',
    phone: view.phone || '',
    website: view.website || null,
    hasWebsite: view.hasWebsite,
    hasEmail: Boolean(view.email),
    hasPhone: Boolean(view.phone),
    stage: view.stage,
    saved: Boolean(view.saved),
    arr: null,
    digitalHealthScore: null,
    architectureGaps: [],
    recommendedStrategy: null,
    contactName: null,
    contactTitle: null,
    contactEmail: view.email || null,
  };
}

/**
 * Drives lead extraction + the paginated roster against the secured, org-scoped
 * backend. Discovery charges credits, returns at most 20 distributed, contactable
 * leads per run, and refunds runs that surface nothing new. The roster supports
 * server-side filtering (stage + contact channels + city) and bulk removal.
 */
export function useLeads() {
  const { activeOrg, refreshCredits } = useSession();
  const organizationId = activeOrg?.organizationId;

  const [leads, setLeads] = useState([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [lastRun, setLastRun] = useState(null); // { summary, label }
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const inFlight = useRef(false); // spam-click guard for discovery runs

  const loadPage = useCallback(
    async (pageIndex = 0, f = filters) => {
      if (!organizationId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await api.listLeads(organizationId, {
          page: pageIndex,
          size: PAGE_SIZE,
          stage: f.stage || undefined,
          hasEmail: f.hasEmail ?? undefined,
          hasPhone: f.hasPhone ?? undefined,
          hasWebsite: f.hasWebsite ?? undefined,
          city: f.city || undefined,
        });
        setLeads((data.items || []).map(mapLead));
        setPage(data.page ?? pageIndex);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setHasMore(Boolean(data.hasMore));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [organizationId, filters]
  );

  // Auto-load page 0 on mount + when the org changes; reset filters so the toolbar
  // matches the (unfiltered) data we load. Filter changes reload explicitly below.
  useEffect(() => {
    setFilters(EMPTY_FILTERS);
    loadPage(0, EMPTY_FILTERS);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [organizationId]);

  const runDiscovery = useCallback(
    async ({ city, country, state, niches }) => {
      if (!organizationId) { setError('No active organization.'); return null; }
      if (!city || !city.trim()) { setError('Enter a city to search.'); return null; }
      if (!niches || niches.length === 0) { setError('Select at least one niche before running.'); return null; }
      if (inFlight.current) return null; // ignore rapid double-clicks
      inFlight.current = true;
      setRunning(true);
      setError(null);
      try {
        const summary = await api.discover(organizationId, {
          city: city.trim(), country: country || null, state: state || null, niches,
        });
        setLastRun({ summary, label: city.trim() });
        setFilters(EMPTY_FILTERS);
        await loadPage(0, EMPTY_FILTERS);
        refreshCredits?.(); // search may have spent credits
        return summary;
      } catch (err) {
        setError(err.message);
        refreshCredits?.();
        return null;
      } finally {
        setRunning(false);
        inFlight.current = false;
      }
    },
    [organizationId, loadPage, refreshCredits]
  );

  // Merge one filter field and reload from page 0 (server-side filtering).
  const setFilter = useCallback((key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    loadPage(0, next);
  }, [filters, loadPage]);

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    loadPage(0, EMPTY_FILTERS);
  }, [loadPage]);

  // Remove one lead (frees a roster-cap slot). Optimistic local update.
  const removeLead = useCallback(async (id) => {
    if (!organizationId) return;
    try {
      await api.removeLead(organizationId, id);
      setLeads((prev) => prev.filter((l) => l.id !== id));
      setTotal((t) => Math.max(0, t - 1));
    } catch (err) {
      setError(err.message);
    }
  }, [organizationId]);

  // Bulk remove by scope (SELECTED ids / ALL / UNSAVED). Reloads from server since
  // counts + pages shift substantially. Returns the number removed.
  const bulkDelete = useCallback(async (scope, ids = []) => {
    if (!organizationId) return 0;
    const res = await api.bulkDeleteLeads(organizationId, scope, ids);
    await loadPage(0, filters);
    return res?.removed ?? 0;
  }, [organizationId, loadPage, filters]);

  // Patch a single loaded lead in place (e.g. after a star/save toggle) without a refetch.
  const patchLead = useCallback((id, partial) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...partial } : l)));
  }, []);

  return {
    leads,
    page,
    total,
    totalPages,
    hasMore,
    loading,
    running,
    error,
    lastRun,
    filters,
    pageSize: PAGE_SIZE,
    runDiscovery,
    loadPage,
    setFilter,
    clearFilters,
    removeLead,
    bulkDelete,
    patchLead,
    reload: () => loadPage(page, filters),
  };
}
