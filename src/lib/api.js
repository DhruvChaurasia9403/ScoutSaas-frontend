// Auth-aware API client for the Veloraa backend.
//
// The access token is kept in memory only (never localStorage). The refresh
// token lives in an HttpOnly cookie the browser sends automatically; on a 401 we
// transparently refresh once and retry.

const BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8081/api/v1';

let accessToken = null;
// A single in-flight refresh shared by all callers (see refreshSession).
let refreshInFlight = null;

export function setAccessToken(token) {
  accessToken = token;
  // A fresh token (login / manual set) invalidates any pending refresh race.
  refreshInFlight = null;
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

function rawRequest(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
  return fetch(`${BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    signal,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// Exchange the refresh cookie for a fresh access token. Returns true on success.
//
// Single-flight: refresh tokens ROTATE on the server (each use revokes the prior
// one, and presenting a revoked token trips reuse-detection and burns the whole
// session — logging the user out). So concurrent 401s must NOT each fire their own
// refresh. We share one in-flight promise; every caller awaits the same round-trip.
export function refreshSession() {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const res = await rawRequest('/auth/token/refresh', { method: 'POST', auth: false });
      if (!res.ok) return false;
      const data = await res.json();
      accessToken = data.accessToken;
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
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
  // ── Email + password auth ──────────────────────────────────────────────────
  // register/forgot/resend return a generic { message } (never reveal if the email
  // exists). login/verify/reset/changePassword return { accessToken, expiresIn } and
  // set the refresh cookie — the caller stores the access token via setAccessToken.
  registerWithEmail(email, name, password, website) {
    return request('/auth/register', { method: 'POST', auth: false, body: { email, name, password, website } });
  },
  loginWithEmail(email, password, website) {
    return request('/auth/login', { method: 'POST', auth: false, body: { email, password, website } });
  },
  verifyEmail(token) {
    return request('/auth/verify-email', { method: 'POST', auth: false, body: { token } });
  },
  resendVerification(email) {
    return request('/auth/resend-verification', { method: 'POST', auth: false, body: { email } });
  },
  requestPasswordReset(email) {
    return request('/auth/forgot-password', { method: 'POST', auth: false, body: { email } });
  },
  resetPassword(token, password) {
    return request('/auth/reset-password', { method: 'POST', auth: false, body: { token, password } });
  },
  changePassword(oldPassword, newPassword) {
    return request('/auth/change-password', { method: 'POST', body: { oldPassword, newPassword } });
  },
  updateProfile(name) {
    return request('/auth/me', { method: 'PATCH', body: { name } });
  },
  exportData() {
    return request('/auth/me/export');
  },
  deleteAccount(password) {
    // password is required only for accounts that have one set.
    return request('/auth/me', { method: 'DELETE', body: password ? { password } : {} });
  },
  // body: { city, country, state, niches: [keys] }
  discover(organizationId, body) {
    return request(`/orgs/${organizationId}/discoveries`, { method: 'POST', body });
  },
  // The catalog of selectable niches (key, label, icon).
  listNiches() {
    return request('/discovery/niches');
  },
  // Discovery economics: { searchCost, resultsPerRun, maxOrgsPerLead }.
  discoveryConfig() {
    return request('/discovery/config');
  },
  // Debounced, abortable city autocomplete. Returns [] for short queries.
  geoAutocomplete(q, signal) {
    return request(`/geo/autocomplete?q=${encodeURIComponent(q)}`, { signal });
  },
  // Returns a LeadPage: { items, page, size, total, totalPages, hasMore }.
  // Filters: stage, niche, hasEmail/hasPhone/hasWebsite (booleans), city.
  listLeads(organizationId, params = {}) {
    const query = new URLSearchParams();
    if (params.stage) query.set('stage', params.stage);
    if (params.niche) query.set('niche', params.niche);
    if (params.hasEmail != null) query.set('hasEmail', params.hasEmail);
    if (params.hasPhone != null) query.set('hasPhone', params.hasPhone);
    if (params.hasWebsite != null) query.set('hasWebsite', params.hasWebsite);
    if (params.city) query.set('city', params.city);
    if (params.page != null) query.set('page', params.page);
    if (params.size != null) query.set('size', params.size);
    const qs = query.toString();
    return request(`/orgs/${organizationId}/leads${qs ? `?${qs}` : ''}`);
  },
  // Bulk-remove roster leads. scope: 'SELECTED' (with ids) | 'ALL' | 'UNSAVED'. Returns { removed }.
  bulkDeleteLeads(organizationId, scope, ids = []) {
    return request(`/orgs/${organizationId}/leads/bulk-delete`, {
      method: 'POST',
      body: { scope, ids },
    });
  },
  // Star/unstar a lead into the org's Saved bucket (wishlist); returns the updated lead.
  setLeadSaved(organizationId, orgLeadId, saved) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}/saved`, {
      method: 'PUT',
      body: { saved },
    });
  },
  // The org's Saved bucket — a LeadPage of starred leads, newest-saved first.
  listSavedLeads(organizationId, params = {}) {
    const query = new URLSearchParams();
    if (params.page != null) query.set('page', params.page);
    if (params.size != null) query.set('size', params.size);
    const qs = query.toString();
    return request(`/orgs/${organizationId}/saved-leads${qs ? `?${qs}` : ''}`);
  },
  // Remove a lead from the roster (frees a slot toward the plan's roster cap).
  removeLead(organizationId, orgLeadId) {
    return request(`/orgs/${organizationId}/leads/${orgLeadId}`, { method: 'DELETE' });
  },
  // The org's outbound inbox: threads (one per contacted lead) with their messages.
  listInbox(organizationId) {
    return request(`/orgs/${organizationId}/inbox`);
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
  // Team performance (Agency/Scale): { dashboard, members:[{userId,name,role,sent,replied,replyRatePct,creditsUsed,monthlyCap}] }.
  teamPerformance(organizationId) {
    return request(`/orgs/${organizationId}/analytics/performance`);
  },
  // Owner-only: set a member's rolling-30-day credit cap (null/0 = unlimited).
  setMemberCap(organizationId, userId, monthlyCap) {
    return request(`/orgs/${organizationId}/analytics/performance/members/${userId}/cap`, {
      method: 'POST', body: { monthlyCap: monthlyCap === '' || monthlyCap == null ? null : Number(monthlyCap) },
    });
  },
  adminStats() {
    return request('/admin/stats');
  },
  adminMailControl() {
    return request('/admin/mail-control'); // { emailsPaused }
  },
  adminSetMailPaused(paused) {
    return request('/admin/mail-control', { method: 'POST', body: { paused } });
  },
  // ── Feedback / reviews ────────────────────────────────────────────────────────
  submitFeedback(rating, comment, organizationId) {
    return request('/feedback', { method: 'POST', body: { rating, comment, organizationId: organizationId || null } });
  },
  adminFeedback() {
    return request('/admin/feedback'); // { summary:{count,averageRating}, items:[...] }
  },
  adminPublishFeedback(id, published) {
    return request(`/admin/feedback/${id}/publish`, { method: 'POST', body: { published } });
  },
  adminListOrgs(q) {
    const qs = q && q.trim() ? `?q=${encodeURIComponent(q.trim())}` : '';
    return request(`/admin/orgs${qs}`);
  },
  // { businesses: [{lat,lng,label,count}], users: [...] } for the activity globe.
  adminGeo() {
    return request('/admin/geo');
  },
  // { items:[...], counts:{OPEN,IN_PROGRESS,RESOLVED} } — paginated per status tab.
  adminTickets(status, page = 0) {
    const q = new URLSearchParams({ page });
    if (status) q.set('status', status);
    return request(`/admin/tickets?${q.toString()}`);
  },
  adminUpdateTicket(ticketId, status) {
    return request(`/admin/tickets/${ticketId}`, { method: 'PATCH', body: { status } });
  },
  // ── Support tickets ─────────────────────────────────────────────────────────
  createTicket(body) {
    // body: { subject, description, pageUrl, organizationId }
    return request('/tickets', { method: 'POST', body });
  },
  // ── Referrals ───────────────────────────────────────────────────────────────
  referralStats() {
    return request('/referrals/me');
  },
  claimReferral(code) {
    return request('/referrals/claim', { method: 'POST', body: { code } });
  },
  // ── Bulk auto-send ──────────────────────────────────────────────────────────
  // audience: { saved?, hasWebsite?, limit?, stage? } — saved/hasWebsite are tri-state
  // (true / false / null=any); all optional.
  bulkPreview(organizationId, audience = {}) {
    const q = new URLSearchParams();
    if (audience.saved != null) q.set('saved', audience.saved);
    if (audience.hasWebsite != null) q.set('hasWebsite', audience.hasWebsite);
    if (audience.limit != null) q.set('limit', audience.limit);
    if (audience.stage) q.set('stage', audience.stage);
    const qs = q.toString();
    return request(`/orgs/${organizationId}/bulk-send/preview${qs ? `?${qs}` : ''}`);
  },
  startBulkSend(organizationId, notify, audience = {}) {
    return request(`/orgs/${organizationId}/bulk-send`, {
      method: 'POST',
      body: {
        notify,
        saved: audience.saved ?? null,
        hasWebsite: audience.hasWebsite ?? null,
        limit: audience.limit ?? null,
        stage: audience.stage || null,
      },
    });
  },
  bulkStatus(organizationId) {
    // Returns null when there is no job yet (backend replies 204).
    return request(`/orgs/${organizationId}/bulk-send`);
  },
  cancelBulkSend(organizationId, jobId) {
    return request(`/orgs/${organizationId}/bulk-send/${jobId}/cancel`, { method: 'POST' });
  },
  // ── Notifications (in-app feed) ───────────────────────────────────────────────
  alertSummary() {
    // { unread: number, byCategory: { ACCOUNT: n, OUTREACH: n, ... } }
    return request('/alerts/summary');
  },
  alertList(category, page = 0) {
    const qs = new URLSearchParams({ page });
    if (category) qs.set('category', category);
    return request(`/alerts?${qs.toString()}`);
  },
  alertMarkRead(id) {
    return request(`/alerts/${id}/read`, { method: 'POST' });
  },
  alertMarkAllRead(category) {
    const qs = category ? `?category=${category}` : '';
    return request(`/alerts/read-all${qs}`, { method: 'POST' });
  },
  adminOrgDetail(orgId) {
    return request(`/admin/orgs/${orgId}`);
  },
  adminAdjustCredits(orgId, amount, reason) {
    return request(`/admin/orgs/${orgId}/credits`, { method: 'POST', body: { amount, reason } });
  },
  // ── Subscription / plans ──────────────────────────────────────────────────────
  // The org's current plan + period + allowance.
  getSubscription(organizationId) {
    return request(`/orgs/${organizationId}/subscription`);
  },
  // Public pricing: { plans: [...], activeOffer: {...}|null }.
  getPricing() {
    return request('/subscription/plans', { auth: false });
  },
  // Public social-proof counters: { businesses }. Unauthenticated; cached server-side.
  publicStats() {
    return request('/stats', { auth: false });
  },
  // ── Team / seats ──────────────────────────────────────────────────────────────
  // { seatsUsed, seatsTotal, members:[{userId,email,role,owner}], invites:[{id,email,role,...}] }
  getTeam(organizationId) {
    return request(`/orgs/${organizationId}/team`);
  },
  inviteTeammate(organizationId, email, role) {
    return request(`/orgs/${organizationId}/team/invites`, { method: 'POST', body: { email, role } });
  },
  revokeInvite(organizationId, inviteId) {
    return request(`/orgs/${organizationId}/team/invites/${inviteId}`, { method: 'DELETE' });
  },
  // Re-issue a pending invite's link (rotates the token); returns { token }.
  reissueInviteLink(organizationId, inviteId) {
    return request(`/orgs/${organizationId}/team/invites/${inviteId}/link`, { method: 'POST' });
  },
  removeTeamMember(organizationId, userId) {
    return request(`/orgs/${organizationId}/team/members/${userId}`, { method: 'DELETE' });
  },
  renameWorkspace(organizationId, name) {
    return request(`/orgs/${organizationId}/workspace`, { method: 'PATCH', body: { name } });
  },
  changeMemberRole(organizationId, userId, role) {
    return request(`/orgs/${organizationId}/team/members/${userId}/role`, { method: 'PATCH', body: { role } });
  },
  setMemberName(organizationId, userId, name) {
    return request(`/orgs/${organizationId}/team/members/${userId}/name`, { method: 'PATCH', body: { name } });
  },
  // Push an in-app notification to one member (userId set) or the whole team (userId null).
  notifyTeam(organizationId, { userId = null, title, message }) {
    return request(`/orgs/${organizationId}/team/notify`, { method: 'POST', body: { userId, title, message } });
  },
  leaveWorkspace(organizationId) {
    return request(`/orgs/${organizationId}/team/leave`, { method: 'POST' });
  },
  // Accept an invite as the signed-in user (token from the email link).
  acceptInvite(token) {
    return request('/team/invites/accept', { method: 'POST', body: { token } });
  },
  // Admin: assign an org to a plan (manual until Stripe).
  adminAssignPlan(orgId, planCode) {
    return request(`/admin/orgs/${orgId}/plan`, { method: 'POST', body: { planCode } });
  },
  // Admin: edit a plan's price (USD cents) + monthly credits.
  adminUpdatePlan(planCode, priceUsdCents, monthlyCredits) {
    return request(`/admin/plans/${planCode}`, { method: 'PUT', body: { priceUsdCents, monthlyCredits } });
  },
  // Admin: scheduled offers.
  adminListOffers() {
    return request('/admin/offers');
  },
  adminScheduleOffer(percentOff, label, startsAt, endsAt) {
    return request('/admin/offers', { method: 'POST', body: { percentOff, label, startsAt, endsAt } });
  },
  adminCancelOffer(offerId) {
    return request(`/admin/offers/${offerId}`, { method: 'DELETE' });
  },
  // Operator broadcast — emails a subject/message to every registered user. Returns { recipients }.
  adminBroadcast(subject, message) {
    return request('/admin/broadcast', { method: 'POST', body: { subject, message } });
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
