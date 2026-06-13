import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useSession } from '../context/SessionContext';

/**
 * Maps a backend LeadView onto the shape the table + drawer expect. Analysis
 * fields (health score, gaps, strategy) are null until the Intelligence phase.
 */
function mapLead(view) {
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
 * Manages lead extraction + listing against the secured, org-scoped backend.
 * Loads the org's existing leads on mount, then runExtraction discovers more.
 */
export function useLeads() {
  const { activeOrg } = useSession();
  const organizationId = activeOrg?.organizationId;

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastCity, setLastCity] = useState('');

  const loadLeads = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.listLeads(organizationId);
      setLeads(data.map(mapLead));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  // Show the org's existing leads as soon as we know the org.
  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const runExtraction = useCallback(
    async (city) => {
      if (!organizationId) {
        setError('No active organization.');
        return;
      }
      if (!city) {
        setError('Enter a city to search.');
        return;
      }
      setLoading(true);
      setError(null);
      setLastCity(city);
      try {
        await api.discover(organizationId, { city, country: null, state: null, category: null });
        const data = await api.listLeads(organizationId);
        setLeads(data.map(mapLead));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [organizationId]
  );

  const clearLeads = useCallback(() => {
    setLeads([]);
    setError(null);
    setLastCity('');
  }, []);

  return {
    leads,
    loading,
    error,
    lastCity,
    usingMock: false,
    runExtraction,
    reload: loadLeads,
    clearLeads,
    totalLeads: leads.length,
    actionableContacts: leads.filter((l) => l.hasEmail || l.hasPhone).length,
    aiEvaluated: leads.filter((l) => l.digitalHealthScore != null).length,
  };
}
