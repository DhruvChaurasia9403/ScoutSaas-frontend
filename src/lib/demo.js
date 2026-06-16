// ── BRANCH-ONLY DEMO MODE ─────────────────────────────────────────────────────
// Lets you tour the post-login app on the v2 preview with sample data — no backend,
// no CORS, no email verification. Sign in with the demo credentials below.
//
// GATED so it can NEVER run on production: it only activates on the v2-redesign preview
// host (or localhost). When this branch is merged to main (different host), it's inert.
// Remove this file + the two hooks in api.js before the real launch.

export const DEMO =
  typeof window !== 'undefined' &&
  (window.location.hostname.includes('git-v2-redesign') ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1');

export const DEMO_EMAIL = '12345@gmail.com';
export const DEMO_PASS = '123456789';

const NICHES = [
  { key: 'dentist', label: 'Dentists', icon: 'dentistry' },
  { key: 'restaurant', label: 'Restaurants', icon: 'restaurant' },
  { key: 'salon', label: 'Salons & Spas', icon: 'content_cut' },
  { key: 'gym', label: 'Gyms & Fitness', icon: 'fitness_center' },
  { key: 'cafe', label: 'Cafés', icon: 'local_cafe' },
  { key: 'realestate', label: 'Real Estate', icon: 'home_work' },
  { key: 'law', label: 'Law Firms', icon: 'gavel' },
  { key: 'clinic', label: 'Clinics', icon: 'local_hospital' },
];

const COMPANIES = [
  ['Smile Studio Dental', 'dentist', 'Delhi', 'hello@smilestudio.in', '+91 98100 00001', null, false, 'NEW'],
  ['CityCare Clinic', 'clinic', 'Delhi', 'front@citycare.in', '+91 98100 00002', 'http://citycare.in', true, 'CONTACTED'],
  ['Bright Orthodontics', 'dentist', 'Gurgaon', 'care@brightortho.in', '+91 98100 00003', 'http://brightortho.in', true, 'QUALIFIED'],
  ['Spice Route Kitchen', 'restaurant', 'Delhi', 'book@spiceroute.in', '+91 98100 00004', null, false, 'NEW'],
  ['Urban Fade Salon', 'salon', 'Noida', 'hi@urbanfade.in', '+91 98100 00005', 'http://urbanfade.in', true, 'CONTACTED'],
  ['Iron Temple Gym', 'gym', 'Delhi', 'join@irontemple.in', '+91 98100 00006', null, false, 'PROPOSAL_SENT'],
  ['Bean & Brew Café', 'cafe', 'Gurgaon', 'hello@beanbrew.in', '+91 98100 00007', 'http://beanbrew.in', true, 'WON'],
  ['Apex Realty', 'realestate', 'Noida', 'sales@apexrealty.in', '+91 98100 00008', null, false, 'NEW'],
  ['Verma & Associates', 'law', 'Delhi', 'office@vermalaw.in', '+91 98100 00009', 'http://vermalaw.in', true, 'CONTACTED'],
  ['Glow Skin Clinic', 'clinic', 'Gurgaon', 'appt@glowskin.in', '+91 98100 00010', null, false, 'NEW'],
  ['The Daily Grind', 'cafe', 'Delhi', 'hi@dailygrind.in', '+91 98100 00011', null, false, 'QUALIFIED'],
  ['FitZone Studio', 'gym', 'Noida', 'hello@fitzone.in', '+91 98100 00012', 'http://fitzone.in', true, 'NEW'],
];

// Mutable in-session state so the demo's Save/star and pipeline drag actually persist
// (the request resolver is otherwise stateless). Reset on full page reload.
const savedIds = new Set(['demo-lead-2', 'demo-lead-10']); // a couple pre-starred
const stageOverrides = {};

const leadItems = () =>
  COMPANIES.map((c, i) => {
    const orgLeadId = `demo-lead-${i}`;
    return {
      orgLeadId, leadId: `demo-g-${i}`, name: c[0], category: c[1],
      address: `${100 + i} Connaught Pl`, city: c[2], country: 'India',
      email: c[3], phone: c[4], website: c[5], hasWebsite: c[6],
      stage: stageOverrides[orgLeadId] || c[7],
      saved: savedIds.has(orgLeadId),
    };
  });

const threads = () => [
  {
    orgLeadId: 'demo-lead-1', leadId: 'demo-g-1', company: 'CityCare Clinic', category: 'clinic', city: 'Delhi',
    contactEmail: 'front@citycare.in', contactPhone: '+91 98100 00002', website: 'http://citycare.in',
    stage: 'CONTACTED', status: 'SENT', lastActivityAt: '2026-06-14T09:20:00Z',
    messages: [{ id: 'm1', channel: 'EMAIL', subject: 'Quick idea for citycare.in', body: 'Hi — noticed CityCare’s site isn’t mobile-friendly and is missing HTTPS. I help clinics fix exactly this. Worth a 10-min call?', status: 'SENT', sentAt: '2026-06-14T09:20:00Z', createdAt: '2026-06-14T09:18:00Z', repliedAt: null }],
  },
  {
    orgLeadId: 'demo-lead-6', leadId: 'demo-g-6', company: 'Bean & Brew Café', category: 'cafe', city: 'Gurgaon',
    contactEmail: 'hello@beanbrew.in', contactPhone: '+91 98100 00007', website: 'http://beanbrew.in',
    stage: 'WON', status: 'REPLIED', lastActivityAt: '2026-06-13T16:05:00Z',
    messages: [{ id: 'm2', channel: 'EMAIL', subject: 'Bean & Brew — site refresh', body: 'Loved your café. Your site has no online-order link — that’s lost revenue. I can add it this week.', status: 'REPLIED', sentAt: '2026-06-12T11:00:00Z', createdAt: '2026-06-12T10:58:00Z', repliedAt: '2026-06-13T16:05:00Z' }],
  },
  {
    orgLeadId: 'demo-lead-4', leadId: 'demo-g-4', company: 'Urban Fade Salon', category: 'salon', city: 'Noida',
    contactEmail: 'hi@urbanfade.in', contactPhone: '+91 98100 00005', website: 'http://urbanfade.in',
    stage: 'CONTACTED', status: 'SENT', lastActivityAt: '2026-06-14T08:00:00Z',
    messages: [{ id: 'm3', channel: 'LINKEDIN', subject: null, body: 'Hi! Your booking page 404s on mobile — happy to fix it + add online booking. Interested?', status: 'SENT', sentAt: '2026-06-14T08:00:00Z', createdAt: '2026-06-14T07:59:00Z', repliedAt: null }],
  },
];

const ANALYTICS = {
  funnel: { discovered: 128, analyzed: 54, contacted: 41, replied: 12, won: 4 },
  creditBalance: 148,
  proposals: { total: 9, sent: 6, accepted: 2 },
  pipelineByStage: { NEW: 71, CONTACTED: 29, QUALIFIED: 14, PROPOSAL_SENT: 6, WON: 4, LOST: 4 },
};

const ORGS = [
  { id: 'demo-org', name: 'Demo Studio', personal: false, ownerEmail: DEMO_EMAIL, memberCount: 2, creditBalance: 148, createdAt: '2026-05-02T10:00:00Z', dashboard: { funnel: { discovered: 128, won: 4 } }, members: [{ userId: 'u1', email: DEMO_EMAIL, role: 'OWNER' }, { userId: 'u2', email: 'teammate@demostudio.in', role: 'MEMBER' }] },
  { id: 'org-2', name: 'Northbeam Agency', personal: false, ownerEmail: 'ops@northbeam.io', memberCount: 4, creditBalance: 612, createdAt: '2026-04-18T10:00:00Z', dashboard: { funnel: { discovered: 540, won: 19 } }, members: [{ userId: 'u3', email: 'ops@northbeam.io', role: 'OWNER' }] },
  { id: 'org-3', name: 'Priya Nair', personal: true, ownerEmail: 'priya@freelance.dev', memberCount: 1, creditBalance: 36, createdAt: '2026-06-01T10:00:00Z', dashboard: { funnel: { discovered: 60, won: 1 } }, members: [{ userId: 'u4', email: 'priya@freelance.dev', role: 'OWNER' }] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Resolve an API path to sample data. Throws (401) only for a wrong demo login.
export async function demoResolve(path, method = 'GET', body) {
  await sleep(140);
  const p = path.split('?')[0];
  const M = method.toUpperCase();

  if (p === '/auth/login' && M === 'POST') {
    if (body?.email?.trim().toLowerCase() === DEMO_EMAIL && body?.password === DEMO_PASS) {
      return { accessToken: 'demo-token', expiresIn: 900 };
    }
    const e = new Error('Invalid email or password.'); e.status = 401; throw e;
  }
  if (p === '/auth/me') {
    const name = M === 'PATCH' ? (body?.name || 'Demo User') : 'Demo User';
    return { id: 'u1', name, email: DEMO_EMAIL, role: 'ADMIN', emailVerified: true,
      organizations: [{ organizationId: 'demo-org', name: 'Demo Studio', role: 'OWNER' }] };
  }
  if (p === '/auth/logout') return null;
  if (p === '/inbox/gmail/status') return { connected: true, canRead: true, email: DEMO_EMAIL };
  if (p === '/discovery/config') return { searchCost: 2, resultsPerRun: 20, maxOrgsPerLead: 3 };
  if (p === '/discovery/niches') return NICHES;
  if (p === '/billing/packs') return [
    { code: 'STARTER', credits: 200, amountMinor: 99900, currency: 'INR', label: 'Starter' },
    { code: 'GROWTH', credits: 600, amountMinor: 249900, currency: 'INR', label: 'Growth' },
  ];
  if (p === '/referrals/me') return { code: 'SCOUT-DEMO', referredCount: 2, creditsEarned: 30, rewardPerReferral: 15, inviteeReward: 10, dailyCap: 2 };
  if (p === '/pats') return [];
  if (p === '/admin/stats') return { organizations: 3, users: 6, leads: 728, outreach: 214 };
  if (p === '/admin/orgs') return ORGS;
  if (p.startsWith('/admin/orgs/')) return ORGS[0];
  if (p === '/admin/geo') return { businesses: [
    { lat: 28.61, lng: 77.21, label: 'Delhi', count: 42 }, { lat: 19.07, lng: 72.87, label: 'Mumbai', count: 27 },
    { lat: 12.97, lng: 77.59, label: 'Bengaluru', count: 19 }, { lat: 22.57, lng: 88.36, label: 'Kolkata', count: 11 },
  ], users: [] };
  if (p === '/admin/tickets') return [
    { id: 't1', status: 'OPEN', subject: 'Gmail won’t connect', createdAt: '2026-06-14T07:00:00Z', pageUrl: '/inbox', userEmail: 'priya@freelance.dev', description: 'Clicking Connect Gmail does nothing on Safari.' },
    { id: 't2', status: 'RESOLVED', subject: 'Credit refund question', createdAt: '2026-06-11T07:00:00Z', pageUrl: '/', userEmail: 'ops@northbeam.io', description: 'A run found 0 leads — was I refunded?' },
  ];

  // Saved bucket (wishlist) — must be checked before the generic /leads handler.
  if (p.endsWith('/saved-leads')) {
    const items = leadItems().filter((l) => l.saved);
    return { items, page: 0, size: 20, total: items.length, totalPages: 1, hasMore: false };
  }
  // Star / unstar a lead.
  const savedMatch = p.match(/\/leads\/([^/]+)\/saved$/);
  if (savedMatch && M === 'PUT') {
    const id = savedMatch[1];
    if (body?.saved) savedIds.add(id); else savedIds.delete(id);
    return leadItems().find((l) => l.orgLeadId === id) || null;
  }
  // Stage change (CRM drawer + kanban board drag) — persists in-session.
  const stageMatch = p.match(/\/leads\/([^/]+)\/stage$/);
  if (stageMatch && M === 'PATCH') {
    stageOverrides[stageMatch[1]] = body?.stage;
    return null;
  }

  if (/\/leads(\?|$)/.test(path) && p.endsWith('/leads')) {
    let items = leadItems();
    const stage = new URLSearchParams(path.split('?')[1] || '').get('stage');
    if (stage) items = items.filter((l) => l.stage === stage);
    return { items, page: 0, size: 20, total: items.length, totalPages: 1, hasMore: false };
  }
  if (p.endsWith('/inbox')) return threads();
  if (p.endsWith('/analytics/dashboard')) return ANALYTICS;
  if (p.endsWith('/credits')) return { balance: 148 };
  if (p.endsWith('/bulk-send') && M === 'GET') return null;
  if (p.endsWith('/bulk-send/preview')) return { eligible: 18, dailyRemaining: 32, blocked: 0 };

  // Per-lead drawer GETs (analysis/outreach/followups/proposals/notes/contact-status):
  // return safe empties so the drawer shows its pre-analysis state without crashing.
  if (M === 'GET') return null;
  // Unhandled mutations: pretend success.
  return null;
}
