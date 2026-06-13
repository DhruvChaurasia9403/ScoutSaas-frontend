const API_BASE = 'http://localhost:8081/api';

/**
 * Fetch leads from the backend API
 * @param {string} city - Target city to extract leads for
 * @returns {Promise<Array>} Array of lead objects
 */
export async function fetchLeads(city) {
  const params = new URLSearchParams();
  if (city) params.set('city', city);

  const response = await fetch(`${API_BASE}/leads?${params.toString()}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`API Error ${response.status}: ${errorText}`);
  }

  return response.json();
}

/**
 * Enrich raw API lead with UI-friendly derived fields
 */
export function enrichLead(lead) {
  return {
    ...lead,
    id: lead.id || `lead-${Math.random().toString(36).slice(2)}`,
    hasEmail: Boolean(lead.email),
    hasPhone: Boolean(lead.phone),
    industry: lead.industry || 'Unknown',
    arr: lead.arr || null,
    digitalHealthScore: lead.digitalHealthScore || null,
    architectureGaps: lead.architectureGaps || [],
    recommendedStrategy: lead.recommendedStrategy || null,
    contactName: lead.contactName || null,
    contactTitle: lead.contactTitle || null,
    contactEmail: lead.contactEmail || lead.email || null,
  };
}

// ── Mock data (fallback when API is offline) ────────────────────────────────

export const MOCK_LEADS = [
  {
    id: 'lead-1',
    companyName: 'Obsidian Tech Solutions',
    industry: 'SaaS',
    address: 'Amsterdam, NL',
    phone: '',
    email: 's.jenkins@obsidiantech.nl',
    socialMedia: 'https://linkedin.com/company/obsidian-tech',
    arr: '€5M – €10M',
    hasEmail: true,
    hasPhone: false,
    digitalHealthScore: 75,
    architectureGaps: [
      { severity: 'error', text: 'Legacy CRM integration detected (Salesforce Classic).' },
      { severity: 'warning', text: 'No apparent automated lead routing logic in place.' },
    ],
    recommendedStrategy:
      'Pitch a migration strategy focusing on automated routing. Highlight the inefficiencies of Salesforce Classic and present our modern API-first pipeline solution. Focus messaging on VP of Sales Operations — target specifically Sarah Jenkins based on recent LinkedIn activity regarding workflow optimization.',
    contactName: 'Sarah Jenkins',
    contactTitle: 'VP of Sales Operations',
    contactEmail: 's.jenkins@obsidiantech.nl',
  },
  {
    id: 'lead-2',
    companyName: 'Vanguard Logistics',
    industry: 'Supply Chain',
    address: 'Luxembourg City, LU',
    phone: '+352 621 000 111',
    email: 'info@vanguardlogistics.lu',
    socialMedia: '',
    arr: '€10M – €50M',
    hasEmail: true,
    hasPhone: true,
    digitalHealthScore: 61,
    architectureGaps: [
      { severity: 'warning', text: 'Manual freight tracking processes identified.' },
      { severity: 'info', text: 'No real-time shipment visibility layer detected.' },
    ],
    recommendedStrategy:
      'Lead with cost-reduction narrative. Their manual freight tracking creates measurable inefficiencies. Present an integration-layer solution that sits above their existing ERP and eliminates data silos across depots.',
    contactName: 'Marc Dubois',
    contactTitle: 'COO',
    contactEmail: 'info@vanguardlogistics.lu',
  },
  {
    id: 'lead-3',
    companyName: 'Aether Financial Group',
    industry: 'Fintech',
    address: 'Frankfurt, DE',
    phone: '',
    email: 'contact@aether-financial.de',
    socialMedia: 'https://linkedin.com/company/aether-financial',
    arr: '> €50M',
    hasEmail: true,
    hasPhone: false,
    digitalHealthScore: 88,
    architectureGaps: [
      { severity: 'info', text: 'Opportunity for enhanced data pipeline observability.' },
    ],
    recommendedStrategy:
      'Compliance and auditability angle. As a Fintech with >€50M ARR, their regulatory exposure is significant. Focus on our automated audit trail and compliance reporting capabilities — frame it as risk mitigation, not tooling.',
    contactName: 'Elena Braun',
    contactTitle: 'CTO',
    contactEmail: 'contact@aether-financial.de',
  },
];

export const MOCK_THREADS = [
  {
    id: 'thread-1',
    companyName: 'Acme Corp',
    contactName: 'John Doe',
    contactTitle: 'CTO',
    contactEmail: 'john.doe@acmecorp.com',
    subject: 'Re: Streamlining your internal tools',
    preview: "Thanks for reaching out. We're looking for a custom solution. Can we schedule a quick call?",
    time: '10:42 AM',
    status: 'interested',
    statusLabel: 'Interested',
    messages: [
      {
        id: 'm1',
        direction: 'outbound',
        sender: 'You (AI Outreach)',
        timestamp: 'Oct 26, 9:00 AM',
        body: 'Hi John,\n\nI noticed Acme Corp has been scaling its engineering team rapidly over the last two quarters. Often, internal tooling lags behind headcount growth, leading to inefficiencies in deployment pipelines.\n\nAt Elite B2B, we build custom internal platforms that integrate seamlessly with your existing stack. We recently helped a similar firm reduce their CI/CD overhead by 40%.\n\nWould you be open to a brief 10-minute chat next Tuesday to see if there\'s a fit?\n\nBest,\nSarah (Elite B2B Engine)',
      },
      {
        id: 'm2',
        direction: 'inbound',
        sender: 'John Doe',
        timestamp: 'Today, 10:42 AM',
        body: "Hi Sarah,\n\nGood timing. Thanks for reaching out. We actually are looking for a custom solution right now to replace some legacy administrative dashboards that are slowing down our ops team.\n\nCan we schedule a quick call next week? Let me know what times work for you.\n\nRegards,\nJohn Doe\nCTO, Acme Corp",
      },
    ],
  },
  {
    id: 'thread-2',
    companyName: 'TechFlow Solutions',
    contactName: 'Emma Wilson',
    contactTitle: 'Head of Engineering',
    contactEmail: 'emma@techflow.io',
    subject: 'Confirming our meeting',
    preview: "Perfect, I've accepted the calendar invite. Looking forward to discussing the proposal.",
    time: 'Yesterday',
    status: 'meeting',
    statusLabel: 'Meeting Scheduled',
    messages: [
      {
        id: 'm1',
        direction: 'outbound',
        sender: 'You (AI Outreach)',
        timestamp: 'Oct 25, 8:00 AM',
        body: "Hi Emma,\n\nFollowing our initial exchange, I'd love to set up a 20-minute walk-through of how our platform integrates with your CI/CD setup.\n\nI've sent a calendar invite for next Tuesday at 3 PM CET — does that work?\n\nBest,\nSarah",
      },
      {
        id: 'm2',
        direction: 'inbound',
        sender: 'Emma Wilson',
        timestamp: 'Oct 25, 2:30 PM',
        body: "Hi Sarah,\n\nPerfect, I've accepted the calendar invite. Looking forward to discussing the engineering proposal.\n\nSee you Tuesday!\nEmma",
      },
    ],
  },
  {
    id: 'thread-3',
    companyName: 'Nexus Industries',
    contactName: 'Klaus Bauer',
    contactTitle: 'VP Operations',
    contactEmail: 'k.bauer@nexus-ind.de',
    subject: 'Software Engineering Proposal',
    preview: "I'm swamped this week, can you follow up with me around mid-November?",
    time: 'Oct 24',
    status: 'followup',
    statusLabel: 'Follow Up',
    messages: [
      {
        id: 'm1',
        direction: 'outbound',
        sender: 'You (AI Outreach)',
        timestamp: 'Oct 23, 9:00 AM',
        body: "Hi Klaus,\n\nI wanted to share a brief proposal on how we've helped manufacturing companies like Nexus streamline their operations software.\n\nWould you have 15 minutes this week to discuss?\n\nBest,\nSarah",
      },
      {
        id: 'm2',
        direction: 'inbound',
        sender: 'Klaus Bauer',
        timestamp: 'Oct 24, 11:00 AM',
        body: "Hi Sarah,\n\nI'm swamped this week, can you follow up with me around mid-November?\n\nKlaus",
      },
    ],
  },
  {
    id: 'thread-4',
    companyName: 'Global Logistics Ltd',
    contactName: 'Anna Fischer',
    contactTitle: 'Director of IT',
    contactEmail: 'a.fischer@globallogistics.eu',
    subject: 'Re: Optimizing routing software',
    preview: "We are reviewing the materials you sent over. We will get back to you by end of day Friday.",
    time: 'Oct 22',
    status: 'pending',
    statusLabel: 'Pending Review',
    messages: [
      {
        id: 'm1',
        direction: 'outbound',
        sender: 'You (AI Outreach)',
        timestamp: 'Oct 21, 10:00 AM',
        body: "Hi Anna,\n\nI'm reaching out regarding an opportunity to optimize your routing software infrastructure. I've attached a brief case study from a comparable logistics operation.\n\nHappy to walk you through the details at your convenience.\n\nBest,\nSarah",
      },
      {
        id: 'm2',
        direction: 'inbound',
        sender: 'Anna Fischer',
        timestamp: 'Oct 22, 4:15 PM',
        body: "Hi Sarah,\n\nWe are reviewing the materials you sent over. We will get back to you by end of day Friday.\n\nAnna",
      },
    ],
  },
];
