// Auth-aware API client for the Veloraa backend.
//
// The access token is kept in memory only (never localStorage). The refresh
// token lives in an HttpOnly cookie the browser sends automatically; on a 401 we
// transparently refresh once and retry.

const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8081/api/v1';

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token;
}

async function parseError(res) {
  let detail = `Request failed (${res.status})`;
  try {
    const body = await res.json();
    detail = body.detail || body.title || detail;
  } catch {
    /* non-JSON error body */
  }
  const error = new Error(detail);
  error.status = res.status;
  return error;
}

function rawRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
  return fetch(`${BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// Exchange the refresh cookie for a fresh access token. Returns true on success.
export async function refreshSession() {
  const res = await rawRequest('/auth/token/refresh', { method: 'POST', auth: false });
  if (!res.ok) return false;
  const data = await res.json();
  accessToken = data.accessToken;
  return true;
}

async function request(path, opts = {}) {
  let res = await rawRequest(path, opts);
  if (res.status === 401 && opts.auth !== false) {
    const refreshed = await refreshSession();
    if (refreshed) res = await rawRequest(path, opts);
  }
  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return null;
  const contentType = res.headers.get('content-type') || '';
  return contentType.includes('application/json') ? res.json() : res.text();
}

export const api = {
  // Full-page redirect into the Google OAuth flow.
  login() {
    window.location.href = `${BASE}/auth/google`;
  },
  refreshSession,
  me() {
    return request('/auth/me');
  },
  async logout() {
    try {
      await request('/auth/logout', { method: 'POST', auth: false });
    } finally {
      accessToken = null;
    }
  },
  discover(organizationId, body) {
    return request(`/orgs/${organizationId}/discoveries`, { method: 'POST', body });
  },
  listLeads(organizationId, params = {}) {
    const query = new URLSearchParams();
    if (params.stage) query.set('stage', params.stage);
    const qs = query.toString();
    return request(`/orgs/${organizationId}/leads${qs ? `?${qs}` : ''}`);
  },
  getCredits(organizationId) {
    return request(`/orgs/${organizationId}/credits`);
  },
  analyzeLead(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/analyze`, { method: 'POST' });
  },
  getAnalysis(organizationId, orgLeadId) {
    // Returns null when there is no analysis yet (backend replies 204).
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/analysis`);
  },
  listOutreach(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/outreach`);
  },
  generateOutreach(organizationId, orgLeadId, channel) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/outreach`, {
      method: 'POST',
      body: { channel },
    });
  },
  updateOutreach(organizationId, orgLeadId, messageId, draft) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/outreach/${messageId}`, {
      method: 'PUT',
      body: draft,
    });
  },
  changeStage(organizationId, orgLeadId, stage) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/stage`, {
      method: 'PATCH',
      body: { stage },
    });
  },
  listNotes(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/notes`);
  },
  addNote(organizationId, orgLeadId, body) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/notes`, {
      method: 'POST',
      body: { body },
    });
  },
  gmailStatus() {
    return request('/inbox/gmail/status');
  },
  gmailConnect() {
    // Returns { url } — the SPA then does window.location = url.
    return request('/inbox/gmail/connect');
  },
  sendOutreach(organizationId, orgLeadId, messageId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/send`, {
      method: 'POST',
      body: { messageId },
    });
  },
  listPacks() {
    return request('/billing/packs');
  },
  createOrder(organizationId, packCode) {
    return request(`/orgs/${organizationId}/billing/orders`, { method: 'POST', body: { packCode } });
  },
  verifyPayment(organizationId, body) {
    // body: { orderId, paymentId, signature }
    return request(`/orgs/${organizationId}/billing/verify`, { method: 'POST', body });
  },
  getFollowups(organizationId, orgLeadId) {
    // Returns null when there is no sequence yet (backend replies 204).
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/followups`);
  },
  startFollowups(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/followups`, { method: 'POST' });
  },
  cancelFollowups(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/followups/cancel`, { method: 'POST' });
  },
  getContactStatus(organizationId, orgLeadId) {
    // { blocked, reason, retryAfter, lastContactedAt }
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/contact-status`);
  },
  listProposals(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/proposals`);
  },
  generateProposal(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/proposals`, { method: 'POST' });
  },
  updateProposal(organizationId, proposalId, body) {
    // body: { title, content, priceMinor, currency }
    return request(`/orgs/${organizationId}/proposals/${proposalId}`, { method: 'PUT', body });
  },
  shareProposal(organizationId, proposalId) {
    return request(`/orgs/${organizationId}/proposals/${proposalId}/share`, { method: 'POST' });
  },
  setProposalStatus(organizationId, proposalId, status) {
    return request(`/orgs/${organizationId}/proposals/${proposalId}/status`, { method: 'POST', body: { status } });
  },
  getPublicProposal(token) {
    return request(`/p/${token}`, { auth: false });
  },
  getAnalytics(organizationId) {
    return request(`/orgs/${organizationId}/analytics/dashboard`);
  },
  adminStats() {
    return request('/admin/stats');
  },
  adminListOrgs() {
    return request('/admin/orgs');
  },
  adminOrgDetail(orgId) {
    return request(`/admin/orgs/${orgId}`);
  },
  adminAdjustCredits(orgId, amount, reason) {
    return request(`/admin/orgs/${orgId}/credits`, { method: 'POST', body: { amount, reason } });
  },
  listPats() {
    return request('/pats');
  },
  createPat(organizationId, name, scope) {
    return request('/pats', { method: 'POST', body: { organizationId, name, scope } });
  },
  revokePat(patId) {
    return request(`/pats/${patId}`, { method: 'DELETE' });
  },
};

// The MCP server endpoint (PAT-authenticated), for the setup snippet.
export const MCP_URL = `${BASE}/mcp`;
