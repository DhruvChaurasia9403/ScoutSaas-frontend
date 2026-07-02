import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useMotionValueEvent } from 'motion/react';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';
import BrandMark from '../components/ui/BrandMark';

/*
 * Public marketing landing page — Sendzy-LP style: pure-black monochrome canvas,
 * sharp corners (no border-radius), a 1280px rail frame with labeled section
 * strips between blocks, hairline-grid cards, Inter. Motion is scroll-native
 * (the Sendzy signatures): a scroll-drawn timeline in "How it works" and a
 * scroll-pinned cinematic canvas that zooms across the workflow stages over an
 * ambient video backdrop. No cursor effects, no dot-field canvases.
 * The palette is hardcoded (not theme-token driven) so the landing is always
 * black regardless of the in-app light/dark preference — matching how the
 * Sendzy marketing site is a fixed-black property separate from the app.
 */

// ── Monochrome palette (mirrors sendzyailp tokens) ───────────────────────────
//   void #000000 · base #0A0A0A · surface #171717 · border/raised #262626
//   subtle #373737 · muted2 #525252 · muted #737373 · dim #A3A3A3 · bright #FFF

/* ── Brand marks ──────────────────────────────────────────────────────────────
   Brand logos are the one place color is allowed through the monochrome LP
   (same rule the Sendzy landing follows). Gmail / LinkedIn / WhatsApp / the
   Google "G" are inlined (crisp at any size, no network); the long-tail marks
   load from the Simple Icons CDN and hide themselves if the CDN is down. */

function GoogleGIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853" />
      <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05" />
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335" />
    </svg>
  );
}

function GmailIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="52 42 88 66" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6" />
      <path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15" />
      <path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2" />
      <path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92" />
      <path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2" />
    </svg>
  );
}

function LinkedInIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="4 4 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path fill="#0288D1" d="M42,37c0,2.762-2.238,5-5,5H11c-2.761,0-5-2.238-5-5V11c0-2.762,2.239-5,5-5h26c2.762,0,5,2.238,5,5V37z" />
      <path fill="#FFF" d="M12 19H17V36H12zM14.485 17h-.028C12.965 17 12 15.888 12 14.499 12 13.08 12.995 12 14.514 12c1.521 0 2.458 1.08 2.486 2.499C17 15.887 16.035 17 14.485 17zM36 36h-5v-9.099c0-2.198-1.225-3.698-3.192-3.698-1.501 0-2.313 1.012-2.707 1.99C24.957 25.543 25 26.511 25 27v9h-5V19h5v2.616C25.721 20.5 26.85 19 29.738 19c3.578 0 6.261 2.25 6.261 7.274L36 36 36 36z" />
    </svg>
  );
}

function WhatsAppIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path fill="#25D366" d="M.057 32l2.25-8.215a15.86 15.86 0 0 1-2.124-7.939C.187 7.066 7.249 0 15.93 0a15.74 15.74 0 0 1 11.205 4.646A15.75 15.75 0 0 1 31.787 15.86c-.004 8.78-7.066 15.85-15.747 15.85a15.84 15.84 0 0 1-7.575-1.928L.057 32zm8.787-5.075a13.16 13.16 0 0 0 6.953 1.954c7.205 0 13.075-5.866 13.08-13.074a13.06 13.06 0 0 0-3.832-9.247 13.06 13.06 0 0 0-9.239-3.832c-7.21 0-13.08 5.866-13.084 13.07a13.03 13.03 0 0 0 1.999 6.965l.31.493-1.331 4.866 4.991-1.31.49.295z" />
      <path fill="#FFFFFF" d="M12.063 9.21c-.293-.652-.601-.665-.879-.677l-.748-.009c-.26 0-.683.097-1.04.487-.358.39-1.365 1.332-1.365 3.248 0 1.916 1.397 3.768 1.591 4.027.195.26 2.697 4.32 6.66 5.879 3.295 1.297 3.965 1.04 4.68.974.715-.065 2.306-.94 2.63-1.85.325-.91.325-1.688.228-1.851-.097-.162-.358-.26-.748-.455-.39-.195-2.306-1.137-2.663-1.267-.358-.13-.618-.195-.879.195-.26.39-1.007 1.267-1.234 1.527-.227.26-.455.293-.845.098-.39-.195-1.647-.607-3.137-1.937-1.16-1.034-1.944-2.31-2.171-2.7-.227-.39-.024-.6.172-.794.176-.175.39-.455.585-.683.195-.227.26-.39.39-.65.13-.26.065-.487-.033-.683-.097-.195-.86-2.118-1.193-2.881z" />
    </svg>
  );
}

// Long-tail brand marks via the Simple Icons CDN; the cell hides if it 404s.
function SimpleIcon({ slug, color = 'white', className = '' }) {
  return (
    <img
      src={`https://cdn.simpleicons.org/${slug}/${color}`}
      alt=""
      loading="lazy"
      className={className}
      onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
      aria-hidden
    />
  );
}

/* ── RadarSweep — original ambient backdrop ───────────────────────────────────
   A slow radar sweep over a dotted "city map" with pulsing lead blips. It's
   the product's own metaphor (scouting a city for businesses) rendered as
   pure CSS/SVG — no stock footage, no borrowed art, GPU-cheap. */
function RadarBg({ className = '', opacity = 1 }) {
  const blips = [
    { x: '30%', y: '34%', d: '0s' }, { x: '62%', y: '26%', d: '1.1s' },
    { x: '74%', y: '58%', d: '2.3s' }, { x: '42%', y: '68%', d: '0.6s' },
    { x: '22%', y: '56%', d: '1.7s' }, { x: '55%', y: '44%', d: '2.9s' },
  ];
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`} style={{ opacity }} aria-hidden>
      {/* Dotted map */}
      <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '26px 26px' }} />
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[150vmin] h-[150vmin]">
        {/* Range rings */}
        {[28, 52, 76, 100].map((s) => (
          <div key={s} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" style={{ width: `${s}%`, height: `${s}%` }} />
        ))}
        {/* Crosshairs */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/[0.04]" />
        <div className="absolute top-1/2 left-0 right-0 h-px bg-white/[0.04]" />
        {/* Rotating sweep */}
        <div
          className="absolute inset-0 rounded-full animate-[spin_10s_linear_infinite]"
          style={{ background: 'conic-gradient(from 0deg, rgba(255,255,255,0.09), rgba(255,255,255,0.02) 55deg, transparent 75deg, transparent 360deg)' }}
        />
      </div>
      {/* Lead blips — pulse on staggered delays */}
      {blips.map((b, i) => (
        <span key={i} className="absolute" style={{ left: b.x, top: b.y }}>
          <span className="block w-1.5 h-1.5 bg-white/70 animate-[ping_3.2s_cubic-bezier(0,0,0.2,1)_infinite]" style={{ animationDelay: b.d }} />
          <span className="absolute inset-0 block w-1.5 h-1.5 bg-white/80" />
        </span>
      ))}
      {/* Vignette so edges recede */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 75% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.85) 100%)' }} />
    </div>
  );
}

// Counts up to `value` the first time it scrolls into view (ease-out cubic).
function CountUp({ value, suffix = '', duration = 1400 }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  const ran = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const run = () => {
      if (ran.current) return;
      ran.current = true;
      let start = 0;
      const step = (t) => {
        if (!start) start = t;
        const p = Math.min(1, (t - start) / duration);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (typeof IntersectionObserver === 'undefined') { run(); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) run(); }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [value, duration]);
  return <span ref={ref} className="tabular-nums">{n.toLocaleString()}{suffix}</span>;
}

const STEPS = [
  { icon: 'travel_explore', title: 'Pick a city + niche', body: 'Choose where you want clients and the kind of business you serve. We pull real, contactable local businesses from OpenStreetMap — no scraping, no stale lists.' },
  { icon: 'auto_awesome', title: 'Audit with AI', body: 'One click scores each lead’s digital health and surfaces the exact gaps — no HTTPS, no mobile, weak SEO — you can fix and sell against.' },
  { icon: 'send', title: 'Reach out & close', body: 'Generate outreach grounded in those gaps, send it from your own Gmail, and let timed follow-ups run until they reply. Then send a proposal.' },
];

// Full functionality showcase — every core capability of the engine.
const FEATURES = [
  { icon: 'travel_explore', title: 'Discover contactable leads', body: 'Pick a city + niche; we pull real local businesses from OpenStreetMap and keep only the ones with an email, phone, or website.' },
  { icon: 'auto_awesome', title: 'AI digital-health audit', body: 'Six 0–100 scores plus a ranked list of concrete gaps — no HTTPS, no mobile, weak SEO — you can fix and sell against.' },
  { icon: 'edit_note', title: 'Grounded AI outreach', body: 'Drafts that cite the lead’s real gaps in your voice — email, LinkedIn, or WhatsApp. Edit before you send.' },
  { icon: 'mark_email_read', title: 'Send from your own Gmail', body: 'Connect once; messages go out as you, so deliverability stays high and replies land in your normal inbox.' },
  { icon: 'forum', title: 'Reply detection', body: 'We watch your threads and auto-stop the follow-up sequence the moment a prospect replies.' },
  { icon: 'schedule_send', title: 'Automated follow-ups', body: 'A Day 3 / 7 / 14 nudge cadence runs itself until they reply or you close the lead.' },
  { icon: 'view_kanban', title: 'Lightweight CRM', body: 'A clean pipeline — New → Contacted → Qualified → Proposal → Won — with notes and a full activity timeline.' },
  { icon: 'bolt', title: 'Bulk auto-send', body: 'Queue a batch and a background worker analyses, drafts, and sends each one — pausing safely on caps or low credits.' },
  { icon: 'description', title: 'AI proposals + share links', body: 'Turn an audit into a client-ready proposal and share it via a public link — no login needed for your prospect.' },
];

const FAQS = [
  { q: 'Where do the leads come from?', a: 'Public OpenStreetMap data — real local businesses by city and niche. We only keep the ones you can actually contact.' },
  { q: 'Do I send from a shared domain?', a: 'No. You connect your own Gmail and outreach is sent as you, which is far better for deliverability and trust.' },
  { q: 'How does pricing work?', a: 'Every plan includes a monthly credit allowance. Finding and browsing leads is always free; a search costs 2 credits (refunded if it finds nothing new) and each AI action — audit, outreach, or proposal — costs 1. Run out mid-month and auto top-up kicks in at $20 / 200 credits. Start free with 25 credits, no card.' },
  { q: 'Is my data safe?', a: 'Your Gmail tokens are encrypted at rest, outreach is rate-limited and suppression-checked, and you can export or delete your data anytime.' },
];

// Per-action credit rates — the heart of the "credits feel concrete" framing.
const CREDIT_ACTIONS = [
  { icon: 'travel_explore', title: 'Browse your roster', cost: 'Free', free: true, note: 'View & filter leads anytime' },
  { icon: 'search', title: 'Run a search', cost: '2 cr', free: false, note: 'Refunded if it finds nothing new' },
  { icon: 'auto_awesome', title: 'AI digital-health audit', cost: '1 cr', free: false, note: 'Six scores + ranked gaps' },
  { icon: 'edit_note', title: 'Generate outreach', cost: '1 cr', free: false, note: 'Email · LinkedIn · WhatsApp' },
  { icon: 'description', title: 'AI proposal', cost: '1 cr', free: false, note: 'Client-ready, shareable link' },
  { icon: 'schedule_send', title: 'Sending & follow-ups', cost: 'Free', free: true, note: 'From your own Gmail' },
];

// Trust strip under the plans — answers the "is this safe / will I get stuck" worries.
const BILLING_TRUST = [
  { icon: 'restart_alt', title: 'Refund on empty', note: 'Searches that surface nothing new are auto-refunded' },
  { icon: 'lock', title: 'Secure checkout', note: 'Stripe · cards · 160+ currencies' },
  { icon: 'event_repeat', title: 'Cancel anytime', note: 'Monthly or annual — no lock-in' },
  { icon: 'bolt', title: 'Instant credits', note: 'Allowance + top-ups apply the moment you pay' },
];

// Illustrative reviews — swap for real customer quotes once you have them.
// Who the engine is built for — concrete, factual workflows (no invented
// testimonials, no stock faces: every line maps to a real product capability).
const PERSONAS = [
  { icon: 'code', who: 'Freelance developers', how: 'Search your city for businesses with broken or missing sites, lead with the audit, and pitch the rebuild — from first search to signed proposal in one tab.' },
  { icon: 'palette', who: 'Design & web studios', how: 'Keep a pipeline of local businesses with weak branding or outdated sites, and send grounded outreach in your voice from your own studio inbox.' },
  { icon: 'groups', who: 'Marketing agencies', how: 'Run bulk campaigns across niches with per-seat caps, team analytics, and follow-ups that stop themselves the moment a prospect replies.' },
  { icon: 'person_search', who: 'Solo SDRs & consultants', how: 'Work a roster capped at 3 senders per business — your prospects haven’t already been emailed by ten other people running the same list.' },
];

// Five stages of the engine — rendered as a static magazine spread (no scroll-jack).
const STAGES = [
  { label: 'Find & understand', desc: 'Lead discovery, the contact filter, and fair distribution fuse into one thing — the right business, reachable, in front of you.',
    cards: [
      { tag: 'Lead engine', title: 'Real local businesses, by niche', body: '17 niches, pulled live from OpenStreetMap — only the ones with an email, phone, or website.', points: ['Up to 20 per run', 'Contactable only'] },
      { tag: 'Audit', title: 'AI scores the opportunity', body: 'Six 0–100 scores plus a ranked list of the gaps you can pitch against.', points: ['Website · SEO · mobile', 'Grounded in real facts'] },
    ] },
  { label: 'Draft in your voice', desc: 'Grounded, multi-channel outreach that cites the lead’s real gaps and sounds like you wrote it — sent from your own inbox.',
    cards: [
      { tag: 'Outreach', title: 'Messages that cite real gaps', body: 'Channel-specific drafts in your voice. Edit anything before it goes out.', points: ['Email · LinkedIn · WhatsApp', 'Signed with your name'] },
      { tag: 'Send', title: 'From your own Gmail', body: 'Connect once; outreach sends as you, with suppression + cooldown checks.', points: ['Best deliverability', 'Replies in your inbox'] },
    ] },
  { label: 'Follow up automatically', desc: 'A cadence that runs itself on a background queue and stops the instant they reply — detected straight from your inbox.',
    cards: [
      { tag: 'Follow up', title: 'Stops the moment they reply', body: 'A Day 3 / 7 / 14 nudge sequence runs itself and cancels on a reply.', points: ['Auto reply-detection', 'No manual chasing'] },
    ] },
  { label: 'Close & scale', desc: 'Track every lead to won, turn an audit into a shareable proposal, and let a worker run outreach in the background.',
    cards: [
      { tag: 'Close', title: 'CRM + shareable proposals', body: 'Pipeline New → Won with a timeline, plus AI proposals behind a public link.', points: ['Activity timeline', 'No-login share link'] },
      { tag: 'Scale', title: 'Bulk auto-send', body: 'Queue up to 200 leads; a worker analyses, drafts and sends — pausing on caps.', points: ['Hands-off outreach', 'Emails you when done'] },
    ] },
  { label: 'Measure everything', desc: 'A live funnel from discovered to won, and full API/MCP access to drive the whole engine from Claude or your own scripts.',
    cards: [
      { tag: 'Measure', title: 'Analytics + API access', body: 'See conversion at every stage and automate the engine programmatically.', points: ['Discovered → won funnel', 'MCP / API tools'] },
    ] },
];

const PROOF_STATS = [
  { value: 17, suffix: '', label: 'Niches, by city' },
  { value: 20, suffix: '', label: 'Contactable leads / run' },
  { value: 100, suffix: '%', label: 'Contactable, always' },
];

// Format USD minor units → "$15" (whole) or "$14.99".
const fmtUsd = (cents) => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`);

/* ── Rail-frame primitives (mirroring sendzyailp's RailFrame/SectionStrip) ─── */

function RailFrame({ children }) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 flex justify-center">
        <div className="relative w-full max-w-[1280px]">
          <div className="absolute inset-y-0 left-0 w-px bg-[#262626]" />
          <div className="absolute inset-y-0 right-0 w-px bg-[#262626]" />
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-[1280px]">{children}</div>
    </div>
  );
}

// Labeled horizontal band between major sections: "[01] · LABEL" + tick dots.
function SectionStrip({ n, label }) {
  return (
    <div className="relative border-y border-[#262626] bg-[#0A0A0A]">
      <div className="px-6 lg:px-10 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-[#525252] tracking-[0.18em]">[{n}]</span>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#737373] font-medium">{label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="block w-1 h-1 bg-[#525252]" />
          <span className="block w-1 h-1 bg-[#525252]" />
          <span className="block w-1 h-1 bg-[#525252]" />
          <span className="block w-1 h-1 bg-white" />
        </div>
      </div>
      {/* Cap ticks at the rail intersections. */}
      <span className="absolute -left-[2.5px] -top-[2.5px] h-[6px] w-[6px] bg-white" />
      <span className="absolute -right-[2.5px] -top-[2.5px] h-[6px] w-[6px] bg-white" />
      <span className="absolute -left-[2.5px] -bottom-[2.5px] h-[6px] w-[6px] bg-white" />
      <span className="absolute -right-[2.5px] -bottom-[2.5px] h-[6px] w-[6px] bg-white" />
    </div>
  );
}

// Tiny uppercase section kicker.
function Kicker({ children }) {
  return <p className="text-[11px] uppercase tracking-[0.22em] text-[#525252] font-semibold mb-4">{children}</p>;
}

/* ── Nav + announcement ─────────────────────────────────────────────────────── */

function AnnouncementBar() {
  return (
    <div className="border-b border-[#262626] bg-[#0A0A0A] text-center py-2 px-4">
      <span className="text-[11.5px] sm:text-[12px] text-[#A3A3A3]">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-success mr-2 align-middle" />
        ScoutSaaS is <span className="text-white font-medium">in beta — start free, no card</span> ·{' '}
        <a href="#get-started" className="text-white hover:underline font-medium">Claim your seat →</a>
      </span>
    </div>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  const LINKS = [
    { href: '#how', label: 'How it works' },
    { href: '#workflow', label: 'Workflow' },
    { href: '#features', label: 'Features' },
    { href: '#pricing', label: 'Pricing' },
    { href: '#faq', label: 'FAQ' },
  ];
  return (
    <>
      <header className="px-6 lg:px-10 py-5 flex items-center justify-between relative z-30">
        <div className="flex items-center gap-2">
          <BrandMark size={30} />
          <span className="text-[16px] font-bold tracking-tight text-white">ScoutSaaS</span>
        </div>
        <nav className="hidden md:flex items-center gap-7 text-[13px] text-[#A3A3A3] font-medium">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-white transition-colors">{l.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href="#get-started" className="hidden sm:block text-[13px] text-[#A3A3A3] hover:text-white transition-colors font-medium">Sign in</a>
          <a href="#get-started" className="group flex items-center gap-1.5 px-3.5 py-2 bg-white text-black text-[13px] font-semibold hover:bg-[#A3A3A3] transition-colors">
            Get started
            <span className="material-symbols-outlined text-[15px] group-hover:translate-x-0.5 transition-transform">arrow_forward</span>
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 border border-[#262626] bg-[#171717] text-white hover:bg-[#262626] transition-colors"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            <span className="material-symbols-outlined text-[18px]">{open ? 'close' : 'menu'}</span>
          </button>
        </div>
      </header>
      {open && (
        <div className="md:hidden border-b border-[#262626] bg-[#0A0A0A]">
          <nav className="flex flex-col px-6 py-2">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}
                className="py-3 text-[14px] text-[#A3A3A3] hover:text-white transition-colors border-b border-[#262626]">
                {l.label}
              </a>
            ))}
            <a href="#get-started" onClick={() => setOpen(false)} className="py-3 text-[14px] text-white font-medium">Sign in</a>
          </nav>
        </div>
      )}
    </>
  );
}

/* ── Hero ───────────────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="relative px-6 lg:px-10 pt-16 sm:pt-20 pb-16 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center overflow-hidden">
      {/* Layered backdrop: a soft white glow bleeding down from the top edge +
          a hairline grid masked to the hero's upper half. Monochrome only. */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 70% 55% at 50% -10%, rgba(255,255,255,0.08), transparent 65%)' }}
        aria-hidden
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent 75%)',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent 75%)',
        }}
        aria-hidden
      />
      <div className="relative">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#262626] bg-[#0A0A0A] text-[11px] font-medium text-[#A3A3A3] mb-6 uppercase tracking-[0.14em]">
          <span className="w-1.5 h-1.5 bg-white" />
          B2B lead engine · now in beta
        </div>
        <h1 className="text-[38px] sm:text-[52px] lg:text-[58px] font-bold leading-[1.03] tracking-tight text-white">
          Find the clients who
          <span className="text-[#737373]"> actually need you.</span>
        </h1>
        <p className="text-[15px] sm:text-[16px] text-[#A3A3A3] mt-6 max-w-xl leading-relaxed">
          ScoutSaaS finds local businesses with a weak web presence, audits them with AI, and helps
          you reach out — from your own inbox. Freelancers and agencies, from cold city to signed
          client in one workspace.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href="#get-started" className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-black text-[13px] font-semibold hover:bg-[#A3A3A3] transition-colors">
            Start free — no card
            <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
          </a>
          <a href="#how" className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#262626] text-white text-[13px] font-semibold hover:bg-[#171717] transition-colors">
            See how it works
          </a>
        </div>
        <div className="mt-7 flex items-center gap-6 text-[12.5px] text-[#A3A3A3]">
          <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-success">check_circle</span>Free starter credits</span>
          <span className="inline-flex items-center gap-1.5"><GmailIcon className="w-4 h-4" />Send from your Gmail</span>
        </div>

        {/* Honest proof: the platform's live discovery counter. */}
        <LiveCounterChip />
      </div>

      {/* Product preview — an auto-playing demo of a discovery run: it scans,
          leads stream in one by one, then the outreach CTA arms. Loops. */}
      <div className="relative">
        <div
          className="absolute -inset-8 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(255,255,255,0.06), transparent 70%)' }}
          aria-hidden
        />
        <HeroDemo />
      </div>
    </section>
  );
}

// Live counter chip under the hero CTAs — real platform number, no invented proof.
function LiveCounterChip() {
  const [businesses, setBusinesses] = useState(null);
  useEffect(() => {
    let alive = true;
    const pull = () => api.publicStats().then((s) => { if (alive) setBusinesses(s?.businesses ?? null); }).catch(() => {});
    pull();
    const id = setInterval(() => { if (!document.hidden) pull(); }, 60000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  if (businesses == null) return null;
  return (
    <div className="mt-8 inline-flex items-center gap-2.5 border border-[#262626] bg-[#0A0A0A] px-3.5 py-2">
      <span className="relative flex w-2 h-2">
        <span className="absolute inline-flex w-full h-full bg-success opacity-60 animate-ping" />
        <span className="relative inline-flex w-2 h-2 bg-success" />
      </span>
      <span className="text-[12px] text-[#A3A3A3]">
        <span className="text-white font-semibold tabular-nums">{businesses.toLocaleString()}</span> businesses discovered on the platform
      </span>
    </div>
  );
}

// The hero's auto-playing discovery demo. Phases: scan → rows stream in →
// outreach CTA arms → hold → restart. Pure timers + framer-motion.
const DEMO_LEADS = [
  { n: 'Smile Studio Dental', s: 92, t: 'No HTTPS · no mobile' },
  { n: 'CityCare Clinic', s: 74, t: 'Weak SEO · no schema' },
  { n: 'Bright Orthodontics', s: 58, t: 'Outdated site' },
];

function HeroDemo() {
  // phase 0 = scanning, 1..3 = that many rows visible, 4 = CTA armed
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const DWELL = [1400, 620, 620, 620, 3800];
    const t = setTimeout(() => setPhase((p) => (p + 1) % 5), DWELL[phase]);
    return () => clearTimeout(t);
  }, [phase]);
  const rows = Math.max(0, Math.min(phase, 3));
  const armed = phase === 4;

  return (
    <div className="relative bg-[#171717] border border-[#262626] overflow-hidden shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]">
      <div className="flex items-center gap-2 px-4 h-10 border-b border-[#262626]">
        <span className="w-2.5 h-2.5 bg-[#373737]" /><span className="w-2.5 h-2.5 bg-[#373737]" /><span className="w-2.5 h-2.5 bg-[#373737]" />
        <span className="ml-2 text-[12px] text-[#737373] font-mono">Delhi · Dentists</span>
        <span className="ml-auto text-[9px] uppercase tracking-[0.16em] text-[#525252] font-semibold border border-[#262626] px-1.5 py-0.5">Product preview</span>
      </div>

      {/* Scan status line */}
      <div className="flex items-center gap-2.5 px-4 h-9 border-b border-[#262626] bg-[#0A0A0A]">
        {armed ? (
          <>
            <span className="material-symbols-outlined text-[14px] text-success">check_circle</span>
            <span className="text-[11.5px] text-[#A3A3A3]">3 contactable leads found — ready for outreach</span>
          </>
        ) : (
          <>
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#525252] border-t-white animate-spin" />
            <span className="text-[11.5px] text-[#A3A3A3]">
              {phase === 0 ? 'Scanning OpenStreetMap for contactable dentists…' : 'Scoring digital health…'}
            </span>
          </>
        )}
      </div>

      <div className="p-4 space-y-px bg-[#262626] min-h-[268px]">
        {DEMO_LEADS.slice(0, rows).map((r, i) => (
          <motion.div
            key={r.n}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-3 p-3 bg-[#171717]"
          >
            <div className="w-9 h-9 bg-[#0A0A0A] border border-[#262626] flex items-center justify-center text-white font-bold text-sm shrink-0">{r.n[0]}</div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-white truncate">{r.n}</div>
              <div className="text-[11px] text-[#737373] truncate">{r.t}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[15px] font-bold text-white tabular-nums">{i < rows ? r.s : 0}</div>
              <div className="text-[9px] uppercase tracking-wider text-[#525252]">opportunity</div>
            </div>
          </motion.div>
        ))}
        {/* Skeleton placeholders while rows stream in */}
        {Array.from({ length: 3 - rows }).map((_, i) => (
          <div key={`sk-${i}`} className="flex items-center gap-3 p-3 bg-[#171717]">
            <div className="w-9 h-9 bg-[#0A0A0A] border border-[#262626] shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-2.5 w-2/5 bg-[#262626] animate-pulse" />
              <div className="h-2 w-3/5 bg-[#202020] animate-pulse" />
            </div>
          </div>
        ))}
        <motion.div
          animate={armed ? { opacity: 1 } : { opacity: 0.35 }}
          transition={{ duration: 0.4 }}
          className="flex items-center justify-center gap-2 py-2.5 bg-white text-black text-[12px] font-semibold"
        >
          <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
          Generate outreach
        </motion.div>
      </div>
    </div>
  );
}

/* ── Proof: static trusted-by row + live stat band ──────────────────────────── */

// Real integration marks — what the engine actually plugs into. Far more
// convincing (and prettier) than a row of made-up agency wordmarks.
const INTEGRATIONS = [
  { name: 'Gmail', node: <GmailIcon className="w-5 h-5" /> },
  { name: 'Google OAuth', node: <GoogleGIcon className="w-[18px] h-[18px]" /> },
  { name: 'LinkedIn', node: <LinkedInIcon className="w-5 h-5" /> },
  { name: 'WhatsApp', node: <WhatsAppIcon className="w-5 h-5" /> },
  { name: 'OpenStreetMap', node: <SimpleIcon slug="openstreetmap" className="w-5 h-5" /> },
  { name: 'Claude MCP', node: <SimpleIcon slug="claude" color="D97757" className="w-5 h-5" /> },
  { name: 'Razorpay', node: <SimpleIcon slug="razorpay" color="white" className="w-5 h-5" /> },
  { name: 'REST API', node: <span className="material-symbols-outlined text-[20px] text-white">api</span> },
];

function TrustedRow() {
  return (
    <div className="px-6 lg:px-10 py-10 border-b border-[#262626]">
      <p className="text-center text-[10px] uppercase tracking-[0.22em] text-[#525252] mb-6 font-medium">Runs on the stack you already trust</p>
      <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-px bg-[#262626] border border-[#262626]">
        {INTEGRATIONS.map((it) => (
          <div key={it.name} className="bg-[#0A0A0A] flex flex-col items-center justify-center gap-2 py-5 px-2 hover:bg-black transition-colors">
            {it.node}
            <span className="text-[10px] text-[#737373] font-medium text-center leading-tight">{it.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatBand() {
  const [businesses, setBusinesses] = useState(null);
  useEffect(() => {
    let alive = true;
    const pull = () => api.publicStats().then((s) => { if (alive) setBusinesses(s?.businesses ?? null); }).catch(() => {});
    pull();
    const id = setInterval(() => { if (!document.hidden) pull(); }, 60000); // stays live while the page is open
    return () => { alive = false; clearInterval(id); };
  }, []);
  return (
    <section className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#262626]">
      {/* Live: real platform-wide discovery count. Hidden until we have a real
          number so we never flash a fake zero. */}
      <div className="bg-black px-6 lg:px-10 py-10">
        <div className="text-[40px] sm:text-[48px] font-bold text-white leading-none tracking-tight tabular-nums">
          {businesses == null ? <span className="opacity-40">—</span> : <CountUp key={businesses} value={businesses} />}
        </div>
        <div className="text-[10.5px] uppercase tracking-[0.18em] text-[#737373] mt-3">Businesses discovered</div>
      </div>
      {PROOF_STATS.map((s) => (
        <div key={s.label} className="bg-black px-6 lg:px-10 py-10">
          <div className="text-[40px] sm:text-[48px] font-bold text-white leading-none tracking-tight">
            <CountUp value={s.value} suffix={s.suffix} />
          </div>
          <div className="text-[10.5px] uppercase tracking-[0.18em] text-[#737373] mt-3">{s.label}</div>
        </div>
      ))}
    </section>
  );
}

// Marquee of the real niche catalog — honest, dynamic texture under the stats.
const NICHE_STRIP = [
  ['restaurant', 'Restaurants'], ['local_cafe', 'Cafés'], ['dentistry', 'Dentists'], ['content_cut', 'Salons'],
  ['fitness_center', 'Gyms'], ['medical_services', 'Clinics'], ['hotel', 'Hotels'], ['real_estate_agent', 'Real Estate'],
  ['gavel', 'Law Firms'], ['calculate', 'Accountants'], ['car_repair', 'Auto Repair'], ['spa', 'Spas'],
  ['bakery_dining', 'Bakeries'], ['local_pharmacy', 'Pharmacies'], ['school', 'Schools'], ['storefront', 'Retail'], ['local_florist', 'Florists'],
];

function NicheGroup() {
  return (
    <ul className="flex items-center shrink-0">
      {NICHE_STRIP.map(([icon, label]) => (
        <li key={label} className="flex items-center gap-2 px-6 py-3 border-r border-[#262626] whitespace-nowrap">
          <span className="material-symbols-outlined text-[15px] text-[#737373]">{icon}</span>
          <span className="text-[12px] text-[#A3A3A3] font-medium">{label}</span>
        </li>
      ))}
    </ul>
  );
}

function NicheMarquee() {
  return (
    <div className="relative border-t border-[#262626] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        <NicheGroup />
        <NicheGroup />
      </div>
    </div>
  );
}

/* ── How it works — vertical timeline + sticky trust panel (Pillars style) ──── */

// Scroll-drawn timeline: a faint rail is always visible; a bright overlay line
// draws from the first icon to the last as the section scrolls past, and each
// row lights up (icon tile + copy slide-in) when it crosses the viewport.
function HowTimeline() {
  const timelineRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start 70%', 'end 30%'] });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <div ref={timelineRef} className="relative">
      <div className="absolute left-[21px] w-px bg-[#262626]" style={{ top: 50, bottom: 50 }} aria-hidden />
      <motion.div className="absolute left-[21px] w-px bg-white origin-top" style={{ top: 50, bottom: 50, scaleY: lineScale }} aria-hidden />
      <ul>
        {STEPS.map((s, i) => (
          <StepRow key={s.title} step={s} index={i} isLast={i === STEPS.length - 1} />
        ))}
      </ul>
    </div>
  );
}

function StepRow({ step, index, isLast }) {
  return (
    <li className={`relative flex gap-4 sm:gap-5 ${isLast ? 'pt-6' : 'py-6'}`}>
      <div className="relative z-20 shrink-0">
        <motion.div
          initial={{ borderColor: '#373737' }}
          whileInView={{ borderColor: '#FFFFFF' }}
          viewport={{ once: true, margin: '0px 0px -45% 0px' }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-11 h-11 border-2 bg-black flex items-center justify-center"
          style={{ boxShadow: '0 0 0 5px #000' }}
        >
          <span className="material-symbols-outlined text-[18px] text-white">{step.icon}</span>
        </motion.div>
      </div>
      <motion.div
        initial={{ opacity: 0.35, x: 16 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '0px 0px -45% 0px' }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
        className="flex-1 pt-0.5"
      >
        <p className="text-[9.5px] uppercase tracking-[0.2em] text-[#525252] font-semibold mb-1.5">
          <span className="font-mono tabular-nums">0{index + 1}</span>
          <span className="mx-2 text-[#262626]">·</span>
          <span className="text-white">Step</span>
        </p>
        <h3 className="text-[16px] sm:text-[17px] font-bold tracking-tight text-white mb-1.5 leading-[1.2]">{step.title}</h3>
        <p className="text-[12.5px] text-[#A3A3A3] leading-[1.65] max-w-md">{step.body}</p>
      </motion.div>
    </li>
  );
}

function HowItWorks() {
  return (
    <section id="how" className="px-6 lg:px-10 py-20 lg:py-24">
      <div className="text-center mb-14 max-w-2xl mx-auto">
        <Kicker>How it works</Kicker>
        <h2 className="text-[32px] sm:text-[40px] font-bold tracking-tight leading-tight text-white">
          Three steps.
          <span className="text-[#737373] ml-2">Cold city to warm client.</span>
        </h2>
        <p className="mt-4 text-[14px] text-[#A3A3A3] max-w-xl mx-auto leading-relaxed">
          From the moment you pick a city, ScoutSaaS finds contactable businesses, scores their
          digital health, and drafts outreach that cites the exact gaps you can fix.
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_1.05fr] gap-10 lg:gap-12">
        <HowTimeline />

        {/* Trust panel — "connecting your Gmail is safe", sticky on lg+. */}
        <div className="lg:sticky lg:top-24 self-start">
          <div className="border border-[#262626] bg-[#171717] p-5 sm:p-7">
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-11 h-11 bg-[#0A0A0A] border border-[#262626] flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px] text-success">verified_user</span>
              </div>
              <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#525252] font-semibold">
                Connecting your<br />inbox is safe
              </p>
            </div>
            <h3 className="text-[20px] sm:text-[22px] font-bold text-white leading-[1.2] mb-3 tracking-tight">
              Your Gmail, <span className="text-[#737373]">your identity — nothing stored.</span>
            </h3>
            <p className="text-[12.5px] text-[#A3A3A3] leading-relaxed mb-5">
              <span className="text-white">Outreach sends as you, from your own address.</span>{' '}
              OAuth tokens are AES-256 encrypted at rest and revocable in one click; we never read
              beyond what reply-detection needs.
            </p>

            {/* Channel strip — the real marks this promise covers. */}
            <div className="flex items-center justify-between mb-2.5">
              <p className="text-[9.5px] uppercase tracking-[0.18em] text-[#525252] font-semibold">Outreach channels</p>
              <span className="text-[9px] uppercase tracking-[0.16em] text-success font-semibold">● live</span>
            </div>
            <div className="grid grid-cols-4 gap-px bg-[#262626] border border-[#262626] mb-5">
              <div className="bg-[#0A0A0A] flex items-center justify-center py-3.5"><GmailIcon className="w-5 h-5" /></div>
              <div className="bg-[#0A0A0A] flex items-center justify-center py-3.5"><LinkedInIcon className="w-5 h-5" /></div>
              <div className="bg-[#0A0A0A] flex items-center justify-center py-3.5"><WhatsAppIcon className="w-5 h-5" /></div>
              <div className="bg-[#0A0A0A] flex items-center justify-center py-3.5"><SimpleIcon slug="claude" color="D97757" className="w-5 h-5" /></div>
            </div>

            <ul className="space-y-2.5 text-[11.5px] text-[#737373]">
              <li className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0 mt-0.5">mark_email_read</span>
                <span><span className="text-white">Own-inbox sending</span> — best deliverability, replies land where you work.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0 mt-0.5">speed</span>
                <span><span className="text-white">Rate-limited + suppression-checked</span> — every send passes cooldown and opt-out guards.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0 mt-0.5">balance</span>
                <span><span className="text-white">Fair distribution</span> — a business is handed to at most 3 users, ever.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0 mt-0.5">download</span>
                <span><span className="text-white">Your data is yours</span> — export or delete the account anytime.</span>
              </li>
            </ul>
            <div className="mt-5 pt-4 border-t border-[#262626] grid grid-cols-3 gap-3 text-[10.5px] text-[#A3A3A3]">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0">lock</span>
                <span>AES-256 at rest</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0">key</span>
                <span>OAuth scoped tokens</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[14px] text-white shrink-0">delete</span>
                <span>1-click revoke + delete</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Workflow — cinematic scroll-zoom canvas (Sendzy Features pattern) ────────
   A tall scroll runway pins an h-screen viewport; a framer-motion "camera"
   (single translate+scale transform) rides scroll progress from a zoomed-out
   overview of all five stage clusters into each cluster in turn. An ambient
   video loops at low opacity behind the graph. <lg falls back to a static
   stacked spread built from the same STAGES source of truth. ─────────────── */

const CANVAS_W = 2520;
const CANVAS_H = 640;
const CARD_W = 320;
const CARD_H = 220;
const CLUSTER_X = (i) => 60 + i * 520;

function StageCard({ c, x, y }) {
  return (
    <div className="absolute bg-[#0A0A0A] border border-[#262626] overflow-hidden" style={{ left: x, top: y, width: CARD_W, height: CARD_H }}>
      <div className="p-4 h-full flex flex-col">
        <span className="inline-block text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[#737373] mb-2">{c.tag}</span>
        <h4 className="text-[14.5px] font-bold text-white leading-snug mb-1.5">{c.title}</h4>
        <p className="text-[11.5px] text-[#A3A3A3] leading-relaxed mb-2.5">{c.body}</p>
        <ul className="mt-auto space-y-1">
          {c.points.map((p) => (
            <li key={p} className="flex items-center gap-2 text-[11px] text-[#737373]">
              <span className="w-1 h-1 bg-white shrink-0" />{p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// Connector wires between clusters, with a slow animated dash (reuses .wire-flow).
function WireLayer() {
  return (
    <svg className="absolute inset-0 pointer-events-none" width={CANVAS_W} height={CANVAS_H} aria-hidden>
      {STAGES.slice(0, -1).map((_, i) => {
        const x1 = CLUSTER_X(i) + CARD_W;
        const x2 = CLUSTER_X(i + 1);
        return (
          <g key={i}>
            <line x1={x1} y1={CANVAS_H / 2} x2={x2} y2={CANVAS_H / 2} stroke="#373737" strokeWidth="1" />
            <line x1={x1} y1={CANVAS_H / 2} x2={x2} y2={CANVAS_H / 2} stroke="#FFFFFF" strokeWidth="1" strokeDasharray="6 26" className="wire-flow" opacity="0.6" />
            <rect x={x2 - 5} y={CANVAS_H / 2 - 2.5} width="5" height="5" fill="#FFFFFF" />
          </g>
        );
      })}
    </svg>
  );
}

function CinematicWorkflow() {
  const sectionRef = useRef(null);
  const canvasAreaRef = useRef(null);
  const [vp, setVp] = useState({ w: 1100, h: 620 });

  useEffect(() => {
    const el = canvasAreaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      if (r.width > 0 && r.height > 0) setVp({ w: r.width, h: r.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });

  // Camera keyframes: overview → each of the 5 clusters. Each stage gets an
  // enter stop + a hold stop so the camera rests before the next transition.
  const sFit = useMemo(() => Math.min(vp.w / CANVAS_W, vp.h / CANVAS_H), [vp]);
  const focus = useMemo(() => {
    const overview = { cx: CANVAS_W / 2, cy: CANVAS_H / 2, s: sFit };
    const clusters = STAGES.map((_, i) => ({ cx: CLUSTER_X(i) + CARD_W / 2, cy: CANVAS_H / 2, s: 1.1 }));
    return [overview, ...clusters];
  }, [sFit]);

  const stops = [0.0, 0.11, 0.17, 0.28, 0.34, 0.45, 0.51, 0.62, 0.68, 0.79, 0.85, 1.0];
  const expand = (vals) => vals.flatMap((v) => [v, v]);

  const scale = useTransform(scrollYProgress, stops, expand(focus.map((f) => f.s)));
  const cx = useTransform(scrollYProgress, stops, expand(focus.map((f) => f.cx)));
  const cy = useTransform(scrollYProgress, stops, expand(focus.map((f) => f.cy)));
  // With transform-origin 0 0, putting canvas-point (cx,cy) at the viewport
  // centre means translating by (vw/2 - cx*s, vh/2 - cy*s).
  const tx = useTransform([scale, cx], ([s, c]) => vp.w / 2 - c * s);
  const ty = useTransform([scale, cy], ([s, c]) => vp.h / 2 - c * s);

  // Active stage (−1 = overview) drives the HUD + cluster dimming.
  const [active, setActive] = useState(-1);
  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    let next = -1;
    if (p >= 0.82) next = 4;
    else if (p >= 0.65) next = 3;
    else if (p >= 0.48) next = 2;
    else if (p >= 0.31) next = 1;
    else if (p >= 0.14) next = 0;
    setActive((prev) => (prev === next ? prev : next));
  });

  const hud = active === -1
    ? { n: '00', label: 'The whole workflow', desc: 'Five stages, one engine — scroll to ride through each one.' }
    : { n: `0${active + 1}`, label: STAGES[active].label, desc: STAGES[active].desc };

  return (
    <section id="workflow">
      {/* Desktop: pinned cinematic canvas. */}
      <div className="hidden lg:block">
        <div ref={sectionRef} className="relative" style={{ height: '380vh' }}>
          <div className="sticky top-0 h-screen w-full overflow-hidden bg-black flex flex-col">
            {/* Ambient backdrop — the product's own metaphor: a radar sweep
                scouting a dotted city map, with lead blips pulsing as it passes. */}
            <RadarBg opacity={0.75} />

            {/* HUD — stage caption + progress dots. */}
            <div className="relative z-10 flex justify-center px-6 pt-6 pb-3 shrink-0">
              <div className="border border-[#262626] bg-black/80 backdrop-blur-sm px-5 py-3 w-[min(760px,92vw)]">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[10px] font-mono text-[#525252] tracking-[0.18em] shrink-0">[{hud.n} / 05]</span>
                    <span className="text-[13px] font-bold text-white truncate">{hud.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {STAGES.map((_, i) => (
                      <span key={i} className={`block h-1 transition-all duration-300 ${i === active ? 'w-6 bg-white' : 'w-1 bg-[#373737]'}`} />
                    ))}
                  </div>
                </div>
                <p className="text-[11.5px] text-[#A3A3A3] mt-1.5 leading-relaxed truncate">{hud.desc}</p>
              </div>
            </div>

            {/* Canvas area — the camera pans/zooms this layer. */}
            <div ref={canvasAreaRef} className="relative flex-1 overflow-hidden">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
                aria-hidden
              />
              <motion.div
                className="absolute top-0 left-0"
                style={{ x: tx, y: ty, scale, transformOrigin: '0 0', width: CANVAS_W, height: CANVAS_H }}
              >
                <WireLayer />
                {STAGES.map((st, i) => {
                  const x = CLUSTER_X(i);
                  const two = st.cards.length > 1;
                  return (
                    <motion.div
                      key={st.label}
                      animate={{ opacity: active === -1 || active === i ? 1 : 0.22 }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {/* Cluster label above the cards */}
                      <div className="absolute" style={{ left: x, top: two ? 44 : 164, width: CARD_W }}>
                        <p className="text-[10px] uppercase tracking-[0.2em] font-semibold">
                          <span className="font-mono text-[#525252]">0{i + 1}</span>
                          <span className="mx-2 text-[#262626]">·</span>
                          <span className={active === i ? 'text-white' : 'text-[#737373]'}>{st.label}</span>
                        </p>
                      </div>
                      {st.cards.map((c, j) => (
                        <StageCard key={c.title} c={c} x={x} y={two ? 90 + j * 240 : 210} />
                      ))}
                    </motion.div>
                  );
                })}
              </motion.div>

              {/* Scroll progress line on the bottom edge. */}
              <div className="absolute bottom-0 left-0 right-0 h-px bg-[#262626]">
                <motion.div className="h-full bg-white origin-left" style={{ scaleX: scrollYProgress }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / tablet: static stacked spread from the same STAGES data. */}
      <div className="lg:hidden px-6 py-20">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <Kicker>A closer look</Kicker>
          <h2 className="text-[32px] font-bold tracking-tight leading-tight text-white">
            The whole workflow.
            <span className="text-[#737373] ml-2">End to end.</span>
          </h2>
        </div>
        <div className="max-w-6xl mx-auto space-y-12">
          {STAGES.map((st, i) => (
            <div key={st.label}>
              <p className="text-[9.5px] uppercase tracking-[0.2em] text-[#525252] font-semibold mb-2">
                <span className="font-mono tabular-nums">0{i + 1}</span>
                <span className="mx-2 text-[#262626]">·</span>
                <span className="text-white">Stage</span>
              </p>
              <h3 className="text-[20px] font-bold tracking-tight text-white mb-2">{st.label}</h3>
              <p className="text-[13px] text-[#A3A3A3] leading-relaxed max-w-md mb-4">{st.desc}</p>
              <div className={`grid gap-px bg-[#262626] border border-[#262626] ${st.cards.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                {st.cards.map((c) => (
                  <article key={c.title} className="bg-[#0A0A0A] p-6">
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#737373] mb-3">{c.tag}</span>
                    <h4 className="text-[16px] font-bold text-white leading-snug mb-2">{c.title}</h4>
                    <p className="text-[12.5px] text-[#A3A3A3] leading-relaxed mb-4">{c.body}</p>
                    <ul className="space-y-1.5">
                      {c.points.map((p) => (
                        <li key={p} className="flex items-center gap-2 text-[12px] text-[#737373]">
                          <span className="w-1 h-1 bg-white shrink-0" />{p}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Features — hairline grid ───────────────────────────────────────────────── */

function Features() {
  return (
    <section id="features" className="px-6 lg:px-10 py-20 lg:py-24">
      <div className="text-center mb-14 max-w-2xl mx-auto">
        <Kicker>Why ScoutSaaS</Kicker>
        <h2 className="text-[32px] sm:text-[40px] font-bold tracking-tight leading-tight text-white">
          Everything between finding a lead
          <span className="text-[#737373] ml-2">and closing it.</span>
        </h2>
      </div>
      <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#262626] border border-[#262626]">
        {FEATURES.map((f) => (
          <div key={f.title} className="bg-black p-6 hover:bg-[#0A0A0A] transition-colors">
            <div className="w-10 h-10 border border-[#262626] bg-[#0A0A0A] flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[19px] text-white">{f.icon}</span>
            </div>
            <h3 className="text-[15px] font-bold text-white mb-1.5">{f.title}</h3>
            <p className="text-[12.5px] text-[#A3A3A3] leading-relaxed">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Statement band ─────────────────────────────────────────────────────────── */

function Statement() {
  return (
    <section className="px-6 lg:px-10 py-20 lg:py-28 text-center">
      <Kicker>Why it works</Kicker>
      <h2 className="text-[28px] sm:text-[40px] lg:text-[46px] font-bold tracking-tight leading-[1.1] max-w-4xl mx-auto text-white">
        Bought lead lists are stale and everyone gets the same names.
        <span className="text-[#737373]"> ScoutSaaS finds the businesses that actually need you — and shows them to almost no one else.</span>
      </h2>
      <div className="mt-14 max-w-3xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-px bg-[#262626] border border-[#262626]">
        {[['≤ 3', 'users per business, ever'], ['17', 'niches, by city'], ['1', 'credit per AI action'], ['100%', 'contactable leads']].map(([n, l]) => (
          <div key={l} className="bg-black px-4 py-8">
            <div className="text-[30px] sm:text-[36px] font-bold text-white leading-none">{n}</div>
            <div className="text-[11px] text-[#737373] mt-2 leading-snug">{l}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Personas — who it's for (factual, capability-backed) ──────────────────── */

function Personas() {
  return (
    <section className="px-6 lg:px-10 py-20 lg:py-24">
      <div className="text-center mb-14 max-w-2xl mx-auto">
        <Kicker>Who it's for</Kicker>
        <h2 className="text-[32px] sm:text-[40px] font-bold tracking-tight leading-tight text-white">
          Built for the way
          <span className="text-[#737373] ml-2">you win clients.</span>
        </h2>
      </div>
      <div className="max-w-6xl mx-auto grid sm:grid-cols-2 gap-px bg-[#262626] border border-[#262626]">
        {PERSONAS.map((p) => (
          <div key={p.who} className="bg-[#0A0A0A] p-7 hover:bg-black transition-colors">
            <div className="w-10 h-10 border border-[#262626] bg-[#171717] flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-[19px] text-white">{p.icon}</span>
            </div>
            <h3 className="text-[16px] font-bold text-white mb-2">{p.who}</h3>
            <p className="text-[13px] text-[#A3A3A3] leading-relaxed">{p.how}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Pricing ────────────────────────────────────────────────────────────────── */

function Pricing({ pricing }) {
  const offer = pricing?.activeOffer || null;
  const PLANS = [
    { name: 'Free', price: '$0', period: '', credits: '50 credits / mo', note: 'Try the full loop', feats: ['Find + audit + draft', 'No card required'], cta: 'Start free', highlight: false, badge: null },
    { name: 'Freelancer', price: '$15', period: '/mo', credits: '500 credits / mo', note: 'Solo freelancers', feats: ['Send from your own Gmail', 'CRM pipeline', '1 seat'], cta: 'Start Freelancer', highlight: false, badge: null },
    { name: 'Pro', price: '$39', period: '/mo', credits: '2,000 credits / mo', note: 'Full-time outbound', feats: ['Follow-up automation', 'Bulk campaigns', '2 seats'], cta: 'Start Pro', highlight: true, badge: 'Most popular' },
    { name: 'Agency', price: '$99', period: '/mo', credits: '8,000 credits / mo', note: 'Agencies', feats: ['Team workspace', '5 seats', 'Bulk campaigns'], cta: 'Start Agency', highlight: false, badge: null },
    { name: 'Scale', price: '$249', period: '/mo', credits: '25,000 credits / mo', note: 'Outbound at scale', feats: ['API + MCP access', 'White-label', 'Priority processing'], cta: 'Start Scale', highlight: false, badge: 'Best value' },
  ];
  return (
    <section id="pricing" className="px-6 lg:px-10 py-20 lg:py-24">
      <div className="text-center mb-12 max-w-2xl mx-auto">
        <Kicker>Pricing</Kicker>
        <h2 className="text-[32px] sm:text-[40px] font-bold tracking-tight leading-tight text-white">
          Plans that scale
          <span className="text-[#737373] ml-2">with your outreach.</span>
        </h2>
        <p className="mt-4 text-[14px] text-[#A3A3A3] leading-relaxed">
          Start free. Every plan includes a monthly credit allowance — auto top-up only kicks in if
          you run out. Cancel anytime.
        </p>
      </div>

      {offer && (
        <div className="max-w-6xl mx-auto mb-6 flex items-center justify-center gap-2 border border-[#373737] bg-[#171717] px-5 py-3 text-[13px] font-semibold text-white">
          <span className="material-symbols-outlined text-[16px]">local_offer</span>
          {offer.label ? `${offer.label}: ` : ''}{offer.percentOff}% off all plans{offer.endsAt ? ` — ends ${new Date(offer.endsAt).toLocaleDateString()}` : ''}
        </div>
      )}

      <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[#262626] border border-[#262626]">
        {PLANS.map((p) => {
          const apiPlan = pricing?.plans?.find((pl) => pl.code === p.name.toUpperCase());
          const baseCents = apiPlan ? apiPlan.priceUsdCents : null;
          const credits = apiPlan ? `${apiPlan.monthlyCredits.toLocaleString()} credits / mo` : p.credits;
          const basePrice = baseCents != null ? fmtUsd(baseCents) : p.price;
          const discounted = (offer && baseCents != null && baseCents > 0)
            ? fmtUsd(Math.round((baseCents * (100 - offer.percentOff)) / 100)) : null;
          return (
            <div key={p.name} className={`relative p-5 flex flex-col ${p.highlight ? 'bg-[#171717]' : 'bg-black'}`}>
              {p.highlight && <span className="absolute inset-x-0 top-0 h-[2px] bg-white" />}
              {p.badge && (
                <div className={`inline-block self-start text-[9px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5 mb-3 ${p.highlight ? 'bg-white text-black' : 'border border-[#373737] text-[#A3A3A3]'}`}>{p.badge}</div>
              )}
              <div className="text-[14px] font-bold text-white">{p.name}</div>
              <div className="text-[11px] text-[#737373] mb-3">{p.note}</div>
              <div className="flex items-end gap-1.5 mb-1">
                {discounted && <span className="text-[14px] text-[#525252] line-through mb-1">{basePrice}</span>}
                <span className="text-[28px] font-bold leading-none text-white">{discounted || basePrice}</span>
                {p.period && <span className="text-[12px] text-[#737373] mb-0.5">{p.period}</span>}
              </div>
              <div className="text-[12px] text-[#A3A3A3] mb-4">{credits}</div>
              <ul className="space-y-1.5 mb-6">
                {p.feats.map((f) => (
                  <li key={f} className="flex items-start gap-1.5 text-[11.5px] text-[#A3A3A3]">
                    <span className="material-symbols-outlined text-[13px] text-white mt-0.5">check</span>{f}
                  </li>
                ))}
              </ul>
              <a href="#get-started" className={`mt-auto block text-center py-2 text-[12px] font-semibold transition-colors ${p.highlight ? 'bg-white text-black hover:bg-[#A3A3A3]' : 'border border-[#373737] text-white hover:bg-[#171717]'}`}>{p.cta}</a>
            </div>
          );
        })}
      </div>
      <p className="max-w-6xl mx-auto text-[12px] text-[#737373] mt-5">
        Every plan includes a monthly credit allowance. Out of credits mid-month? Auto top-up at{' '}
        <span className="text-white font-semibold">$20 / 200 credits</span> ($0.10 each). Annual plans save ~17%.
      </p>

      {/* What your credits buy — hairline grid of per-action rates. */}
      <div className="max-w-6xl mx-auto mt-16">
        <div className="flex items-end justify-between flex-wrap gap-3 mb-7">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#525252] font-semibold mb-2">Credit usage</p>
            <h3 className="text-[22px] sm:text-[26px] font-bold tracking-tight text-white">What your credits buy</h3>
          </div>
          <p className="text-[13px] text-[#A3A3A3] max-w-sm sm:text-right">
            Mix and match however you like — these are the per-action rates. Finding and browsing
            leads is always free.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[#262626] border border-[#262626]">
          {CREDIT_ACTIONS.map((a) => (
            <div key={a.title} className="bg-black p-5 flex items-start gap-4">
              <div className="w-10 h-10 border border-[#262626] bg-[#0A0A0A] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-white text-[18px]">{a.icon}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[13.5px] font-bold text-white leading-tight">{a.title}</h4>
                  <span className={`shrink-0 inline-flex items-center px-1.5 py-0.5 font-mono text-[10.5px] font-semibold border ${a.free ? 'text-success border-success/30' : 'text-white border-[#373737]'}`}>{a.cost}</span>
                </div>
                <p className="text-[12px] text-[#737373] mt-1 leading-relaxed">{a.note}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Trust strip */}
        <div className="mt-px grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#262626] border border-[#262626] border-t-0">
          {BILLING_TRUST.map((t) => (
            <div key={t.title} className="bg-[#0A0A0A] p-4 sm:p-5 flex items-start gap-3">
              <span className="material-symbols-outlined text-white text-[18px] shrink-0">{t.icon}</span>
              <div>
                <div className="text-[12.5px] font-bold text-white">{t.title}</div>
                <div className="text-[11.5px] text-[#737373] mt-0.5 leading-snug">{t.note}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── FAQ ────────────────────────────────────────────────────────────────────── */

function FAQ() {
  return (
    <section id="faq" className="px-6 lg:px-10 py-20 lg:py-24">
      <div className="max-w-[720px] mx-auto">
        <div className="text-center mb-10">
          <Kicker>Questions</Kicker>
          <h2 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-white">Questions, answered.</h2>
        </div>
        <div className="border border-[#262626] divide-y divide-[#262626] bg-[#0A0A0A]">
          {FAQS.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex items-center justify-between cursor-pointer list-none text-[14.5px] font-semibold text-white">
                {f.q}
                <span className="material-symbols-outlined text-[#737373] text-[18px] group-open:rotate-45 transition-transform">add</span>
              </summary>
              <p className="text-[13px] text-[#A3A3A3] leading-relaxed mt-3">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Auth form (functionality unchanged; restyled sharp + monochrome) ───────── */

function AuthForm() {
  const { login, loginWithEmail, registerWithEmail } = useSession();
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [hp, setHp] = useState(''); // honeypot — stays empty for real users; only bots fill it
  const isSignup = mode === 'signup';

  const field =
    'w-full bg-[#0A0A0A] border border-[#262626] px-4 py-2.5 text-[13.5px] text-white ' +
    'placeholder:text-[#525252] outline-none focus:border-[#737373] transition-colors';

  async function submit(e) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (isSignup && !agreed) { setError('Please accept the Terms and Privacy Policy to continue.'); return; }
    setBusy(true);
    try {
      if (isSignup) {
        await registerWithEmail(email.trim(), name.trim(), password, hp);
        setNotice('Almost there — check your inbox for a link to verify your email and activate your account.');
        setPassword('');
      } else {
        await loginWithEmail(email.trim(), password, hp);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next) { setMode(next); setError(null); setNotice(null); }

  return (
    <form onSubmit={submit} className="bg-[#171717] border border-[#262626] p-6">
      <div className="grid grid-cols-2 border border-[#262626] mb-5 text-[12.5px] font-semibold">
        <button type="button" onClick={() => switchMode('signup')}
          className={`py-2 transition-colors ${isSignup ? 'bg-white text-black' : 'bg-[#0A0A0A] text-[#737373] hover:text-white'}`}>
          Create account
        </button>
        <button type="button" onClick={() => switchMode('signin')}
          className={`py-2 transition-colors ${!isSignup ? 'bg-white text-black' : 'bg-[#0A0A0A] text-[#737373] hover:text-white'}`}>
          Sign in
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {isSignup && (
          <input className={field} type="text" placeholder="Your name" autoComplete="name"
            value={name} onChange={(e) => setName(e.target.value)} required />
        )}
        <input className={field} type="email" placeholder="you@agency.com" autoComplete="email"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={field} type="password"
          placeholder={isSignup ? 'Create a password (min 8 chars)' : 'Password'}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      </div>

      {isSignup && (
        <label className="flex items-start gap-2 mt-3 text-[12px] text-[#A3A3A3] cursor-pointer select-none">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-white" />
          <span>I agree to the <Link to="/terms" target="_blank" className="text-white hover:underline">Terms</Link> and <Link to="/privacy" target="_blank" className="text-white hover:underline">Privacy Policy</Link>.</span>
        </label>
      )}
      {!isSignup && (
        <div className="mt-2 text-right">
          <Link to="/forgot-password" className="text-[12px] text-[#737373] hover:text-white transition-colors">Forgot password?</Link>
        </div>
      )}

      {/* Honeypot: hidden from humans (clipped, not focusable, ignored by a11y). */}
      <div
        aria-hidden="true"
        style={{ position: 'absolute', width: 1, height: 1, padding: 0, margin: -1, overflow: 'hidden', clip: 'rect(0,0,0,0)', border: 0 }}
      >
        <label>
          Website
          <input type="text" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
        </label>
      </div>

      {error && <div className="mt-4 text-[12.5px] text-error border border-error/30 bg-error/10 px-3 py-2">{error}</div>}
      {notice && <div className="mt-4 text-[12.5px] text-success border border-success/30 bg-success/10 px-3 py-2">{notice}</div>}

      <button type="submit" disabled={busy}
        className="w-full mt-4 py-2.5 text-[13px] font-semibold bg-white text-black hover:bg-[#A3A3A3] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2">
        {busy && <span className="material-symbols-outlined text-[16px] animate-spin">progress_activity</span>}
        {isSignup ? 'Create account' : 'Sign in'}
      </button>

      <div className="flex items-center gap-3 my-4 text-[10px] text-[#525252] uppercase tracking-[0.18em]">
        <span className="flex-1 h-px bg-[#262626]" />or<span className="flex-1 h-px bg-[#262626]" />
      </div>
      <button type="button" onClick={login}
        className="w-full py-2.5 border border-[#262626] bg-[#0A0A0A] text-white text-[13px] font-semibold hover:bg-[#262626] transition-colors inline-flex items-center justify-center gap-3">
        <GoogleGIcon className="w-[18px] h-[18px]" />
        Continue with Google
      </button>
    </form>
  );
}

/* ── CTA / get started ──────────────────────────────────────────────────────── */

function GetStarted() {
  return (
    <section id="get-started" className="relative px-6 lg:px-10 py-20 lg:py-24 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center overflow-hidden">
      <RadarBg opacity={0.4} />
      <div className="relative">
        <Kicker>Get started</Kicker>
        <h2 className="text-[30px] sm:text-[40px] font-bold tracking-tight leading-[1.08] text-white">
          Your next client is
          <span className="text-[#737373]"> one search away.</span>
        </h2>
        <p className="text-[14px] text-[#A3A3A3] mt-5 max-w-md leading-relaxed">
          Create your free workspace, run your first extraction in under a minute, and see who in
          your city needs what you sell.
        </p>
        <div className="mt-7 flex items-center gap-6 text-[12.5px] text-[#A3A3A3]">
          <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-success">verified</span>25 free credits</span>
          <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-white">lock</span>No card required</span>
        </div>
      </div>
      <div className="relative w-full max-w-md justify-self-center lg:justify-self-end">
        <AuthForm />
      </div>
    </section>
  );
}

/* ── Footer ─────────────────────────────────────────────────────────────────── */

function Footer() {
  const col = 'text-[12.5px] text-[#737373] hover:text-white transition-colors';
  return (
    <footer className="px-6 lg:px-10 pt-14 pb-8">
      <div className="grid sm:grid-cols-[1.4fr_1fr_1fr_1fr] gap-10 pb-10 border-b border-[#262626]">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <BrandMark size={26} />
            <span className="text-[15px] font-bold tracking-tight text-white">ScoutSaaS</span>
          </div>
          <p className="text-[12.5px] text-[#737373] leading-relaxed max-w-xs">
            The B2B lead engine for freelancers and agencies — find local businesses that need
            you, audit them with AI, and reach out from your own inbox.
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#525252] font-semibold mb-3.5">Product</p>
          <ul className="space-y-2.5">
            <li><a href="#how" className={col}>How it works</a></li>
            <li><a href="#workflow" className={col}>The workflow</a></li>
            <li><a href="#features" className={col}>Features</a></li>
            <li><a href="#pricing" className={col}>Pricing</a></li>
          </ul>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#525252] font-semibold mb-3.5">Resources</p>
          <ul className="space-y-2.5">
            <li><Link to="/guide" className={col}>Guide</Link></li>
            <li><a href="#faq" className={col}>FAQ</a></li>
            <li><a href="#get-started" className={col}>Get started</a></li>
          </ul>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#525252] font-semibold mb-3.5">Legal</p>
          <ul className="space-y-2.5">
            <li><Link to="/terms" className={col}>Terms of Service</Link></li>
            <li><Link to="/privacy" className={col}>Privacy Policy</Link></li>
          </ul>
        </div>
      </div>
      <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-[#525252]">
        <span>© {new Date().getFullYear()} ScoutSaaS — B2B Lead Engine</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 bg-success" />
          Leads from OpenStreetMap · Outreach from your own Gmail
        </span>
      </div>
    </footer>
  );
}

/* ── Page ───────────────────────────────────────────────────────────────────── */

export default function LoginPage() {
  // Live pricing (admin-edited prices + any active offer); falls back to the static tiers.
  const [pricing, setPricing] = useState(null);
  useEffect(() => { api.getPricing().then(setPricing).catch(() => {}); }, []);

  return (
    <div className="min-h-screen w-full bg-black text-white antialiased overflow-x-clip" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Extremely subtle dotted overlay — texture on pure black, no color. */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.035) 1px, transparent 1px)', backgroundSize: '28px 28px' }}
        aria-hidden
      />

      <AnnouncementBar />

      <RailFrame>
        <Nav />

        <SectionStrip n="01" label="Intro" />
        <Hero />

        <SectionStrip n="02" label="Proof" />
        <TrustedRow />
        <StatBand />
        <NicheMarquee />

        <SectionStrip n="03" label="How it works" />
        <HowItWorks />

        <SectionStrip n="04" label="The workflow" />
        <CinematicWorkflow />

        <SectionStrip n="05" label="Features" />
        <Features />

        <SectionStrip n="06" label="Why it works" />
        <Statement />

        <SectionStrip n="07" label="Who it's for" />
        <Personas />

        <SectionStrip n="08" label="Pricing" />
        <Pricing pricing={pricing} />

        <SectionStrip n="09" label="Questions" />
        <FAQ />

        <SectionStrip n="10" label="Get started" />
        <GetStarted />

        <SectionStrip n="11" label="Footer" />
        <Footer />
      </RailFrame>
    </div>
  );
}
