import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { api } from '../lib/api';
import DotField from '../components/landing/DotField';
import ThemeToggle from '../components/ui/ThemeToggle';
import BrandMark from '../components/ui/BrandMark';
import Turnstile, { resetTurnstile } from '../components/auth/Turnstile';

/*
 * Public marketing landing page (v2 — editorial theme). All colors are driven by the
 * semantic theme tokens (see index.css + tailwind.config.js), so the page re-themes
 * light↔dark with the rest of the product when `.dark` is toggled on <html>.
 * Reuses the existing auth (Google + email/password).
 */

const STEPS = [
  { n: '01', title: 'Pick a city + niche', body: 'Choose where you want clients and the kind of business you serve. We pull real, contactable local businesses from OpenStreetMap — no scraping, no stale lists.' },
  { n: '02', title: 'Audit with AI', body: 'One click scores each lead’s digital health and surfaces the exact gaps — no HTTPS, no mobile, weak SEO — you can fix and sell against.' },
  { n: '03', title: 'Reach out & close', body: 'Generate outreach grounded in those gaps, send it from your own Gmail, and let timed follow-ups run until they reply. Then send a proposal.' },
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

// Placeholder agency wordmarks — swap for real, confirmed client logos once deals are signed.
const TRUSTED_BY = ['Northbeam', 'Pixelforge', 'Loomwork', 'Vellum', 'Forge Labs', 'Studio Kern', 'Halcyon', 'Brightwork'];

// Per-action credit rates — the heart of the "credits feel concrete" framing.
// `free` actions are highlighted so the meter reads as generous, not metered.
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

// Illustrative reviews — swap for real customer quotes (and avatars) once you have them.
const REVIEWS = [
  { quote: 'Found 40 dentists with broken sites in my city in one afternoon. Closed two before the week was out.', name: 'Aarav Mehta', role: 'Freelance web developer', initials: 'AM' },
  { quote: 'The audit does the selling for me — I just paste the gaps. Reply rates went from “meh” to actually-booking-calls.', name: 'Priya Nair', role: 'Founder, small web studio', initials: 'PN' },
  { quote: 'Sending from my own Gmail with the follow-ups on autopilot is the whole game. It runs while I build.', name: 'Daniel Okoye', role: 'Agency owner', initials: 'DO' },
  { quote: 'The fair-distribution thing is underrated — my prospects haven’t already been emailed by ten other people.', name: 'Sofia Romano', role: 'Solo SDR / consultant', initials: 'SR' },
  { quote: 'Credits-per-action just makes sense. I can see exactly what each lead costs me, and the refunds build trust.', name: 'Marcus Lee', role: 'Freelance designer-developer', initials: 'ML' },
  { quote: 'Bulk auto-send turned outreach from a chore into a background job. I check the inbox, not a to-do list.', name: 'Ishita Verma', role: 'Two-person agency', initials: 'IV' },
];

// A frosted-glass lens halo around the pointer. Physics: it's rendered at 80px and only
// scaled DOWN (so it stays crisp); a smoothed pointer-speed term drives the scale — it GROWS
// while you move and SHRINKS to a small dot when still. It fades out over any [data-no-cursor]
// region (e.g. the interactive dot-field hero, where the normal cursor should show). Touch skips it.
function GlassCursor() {
  const ref = useRef(null);
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(hover: none)').matches) return undefined;
    const el = ref.current;
    let raf = 0;
    let x = window.innerWidth / 2, y = window.innerHeight / 2, tx = x, ty = y;
    let scale = 0.4, vel = 0, scrollVel = 0, hidden = false, lastY = window.scrollY;
    const onMove = (e) => {
      tx = e.clientX; ty = e.clientY;
      hidden = !!(e.target && e.target.closest && e.target.closest('[data-no-cursor]'));
    };
    const onScroll = () => { scrollVel += Math.abs(window.scrollY - lastY); lastY = window.scrollY; };
    const loop = () => {
      const dx = tx - x, dy = ty - y;
      x += dx * 0.22; y += dy * 0.22;
      vel += (Math.hypot(dx, dy) - vel) * 0.25;                          // smoothed pointer speed
      scrollVel *= 0.85;                                                  // scroll-speed friction
      const target = 0.4 + Math.min(vel * 0.05 + scrollVel * 0.03, 1.0);  // grows on MOVE or SCROLL (→1.4 ≈ 112px), shrinks to a dot when still
      scale += (target - scale) * 0.12;
      if (el) {
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
        el.style.opacity = hidden ? '0' : '1';
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="hidden lg:block fixed top-0 left-0 w-20 h-20 rounded-full pointer-events-none z-[9999]"
      style={{
        backdropFilter: 'blur(3px) saturate(150%) brightness(1.05)',
        WebkitBackdropFilter: 'blur(3px) saturate(150%) brightness(1.05)',
        background: 'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.5), rgba(255,255,255,0.05) 60%)',
        border: '1px solid rgba(255,255,255,0.65)',
        boxShadow: 'inset 0 1px 10px rgba(255,255,255,0.45), 0 8px 24px rgba(20,20,20,0.16)',
        transition: 'opacity 0.25s ease',
        willChange: 'transform, opacity',
      }}
    />
  );
}

// Seamless infinite logo roll — two identical groups, translateX(-50%) loops with no jump.
function BrandMarquee({ items }) {
  const Group = () => (
    <ul className="flex items-center gap-x-14 pr-14 shrink-0">
      {items.map((name, i) => (
        <li key={i} className="text-[20px] font-bold tracking-tight text-outline whitespace-nowrap">{name}</li>
      ))}
    </ul>
  );
  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        <Group />
        <Group />
      </div>
    </div>
  );
}

// Counts up to a target the FIRST time it scrolls into view (not on mount).
function CountUp({ value, prefix = '', suffix = '', duration = 1500 }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  const ran = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const run = () => {
      if (ran.current) return;
      ran.current = true;
      let raf = 0, start = 0;
      const step = (t) => {
        if (!start) start = t;
        const prog = Math.min(1, (t - start) / duration);
        setN(Math.round(value * (1 - Math.pow(1 - prog, 3))));
        if (prog < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    if (typeof IntersectionObserver === 'undefined') { run(); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) run(); }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [value, duration]);
  return <span ref={ref}>{prefix}{n.toLocaleString()}{suffix}</span>;
}

const PROOF_STATS = [
  { value: 17, suffix: '', label: 'Niches, by city' },
  { value: 20, suffix: '', label: 'Contactable leads / run' },
  { value: 100, suffix: '%', label: 'Contactable, always' },
];

// Big proof numbers — each counts up from zero as the band scrolls into view. The first cell
// is a LIVE counter of businesses discovered platform-wide (polled), the rest are product facts.
function StatBand() {
  const [businesses, setBusinesses] = useState(null);

  useEffect(() => {
    let alive = true;
    const pull = () => api.publicStats().then((s) => { if (alive) setBusinesses(s?.businesses ?? null); }).catch(() => {});
    pull();
    const id = setInterval(() => { if (!document.hidden) pull(); }, 60000); // tick while the page is open
    return () => { alive = false; clearInterval(id); };
  }, []);

  return (
    <section className="border-y border-outline-variant bg-surface">
      <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-12 sm:py-14 grid grid-cols-2 md:grid-cols-4 gap-y-10">
        {/* Live: businesses discovered. Hidden until we have a real number, so we never flash a fake 0. */}
        <div className="text-center md:text-left md:px-8">
          <div className="text-[44px] sm:text-[56px] font-extrabold text-on-surface leading-none tracking-[-0.03em]">
            {businesses == null ? <span className="opacity-40">—</span> : <CountUp key={businesses} value={businesses} />}
          </div>
          <div className="text-[11px] sm:text-[12px] uppercase tracking-[0.18em] text-outline mt-3">Businesses discovered</div>
        </div>
        {PROOF_STATS.map((s) => (
          <div key={s.label} className="text-center md:text-left md:px-8 md:border-l md:border-outline-variant">
            <div className="text-[44px] sm:text-[56px] font-extrabold text-on-surface leading-none tracking-[-0.03em]">
              <CountUp value={s.value} suffix={s.suffix} />
            </div>
            <div className="text-[11px] sm:text-[12px] uppercase tracking-[0.18em] text-outline mt-3">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

// Detailed capability cards for the horizontally-scrollable "closer look" widget.
// Five stages of the engine, shown as a pinned, panning node-graph.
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

// Horizontally-scrollable widget: snap-scroll on touch, arrow nudges on desktop.
function HScroll({ children }) {
  const ref = useRef(null);
  const nudge = (d) => ref.current?.scrollBy({ left: d * 360, behavior: 'smooth' });
  return (
    <div>
      <div ref={ref} className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 -mx-5 px-5 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      <div className="hidden sm:flex gap-2 mt-6">
        <button onClick={() => nudge(-1)} aria-label="Scroll left" className="w-10 h-10 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface transition">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <button onClick={() => nudge(1)} aria-label="Scroll right" className="w-10 h-10 rounded-full border border-outline-variant flex items-center justify-center hover:bg-surface transition">
          <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
        </button>
      </div>
    </div>
  );
}

function StageCard({ c }) {
  return (
    <article className="shrink-0 w-[320px] rounded-2xl border border-outline-variant bg-surface p-6 shadow-[0_24px_60px_-34px_rgba(20,20,20,0.3)]">
      <span className="inline-block text-[11px] font-bold uppercase tracking-[0.15em] text-primary mb-3">{c.tag}</span>
      <h3 className="text-[19px] font-bold text-on-surface leading-snug mb-2.5">{c.title}</h3>
      <p className="text-[14px] text-on-surface-variant leading-relaxed mb-5">{c.body}</p>
      <ul className="space-y-2">
        {c.points.map((p) => (
          <li key={p} className="flex items-center gap-2 text-[13px] text-on-surface-variant">
            <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>{p}
          </li>
        ))}
      </ul>
    </article>
  );
}

// Pinned "node-graph" section (functionality borrowed from the reference, not its UI).
// On desktop, scrolling DOWN pans the stage clusters sideways while the active stage brightens
// (others dim), the ScoutSaaS orb sits faint in the centre, and a soft discharge fires at the
// final stage. The sticky inner holds the section on screen for the whole pan. Touch/mobile
// falls back to a stacked list. The orb swaps black↔white with the theme for contrast.
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

// Format USD minor units → "$15" (whole) or "$14.99".
const fmtUsd = (cents) => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`);

function WorkflowScroll() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const stickyRef = useRef(null);
  const zoomRef = useRef(null);
  const [desktop, setDesktop] = useState(false);
  const [dims, setDims] = useState({ start: 0, end: 0, height: 0 });
  const [stage, setStage] = useState(0);
  const [charged, setCharged] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const N = STAGES.length;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px) and (hover: hover)');
    const apply = () => setDesktop(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // Measure the centre-x of the first and last clusters (track-local). The pan interpolates
  // the FOCUS point from the first cluster's centre (p=0) to the last's (p=1), so both ends
  // pass dead-centre. Section height = focus travel + one viewport (= how long the pin lasts).
  useEffect(() => {
    if (!desktop) return undefined;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const clusters = track.querySelectorAll('[data-cluster]');
      if (!clusters.length) return;
      const first = clusters[0], last = clusters[clusters.length - 1];
      const start = first.offsetLeft + first.offsetWidth / 2;
      const end = last.offsetLeft + last.offsetWidth / 2;
      const width = last.offsetLeft + last.offsetWidth; // full track content width (for the zoom-out overview)
      let maxH = 0;
      clusters.forEach((c) => { maxH = Math.max(maxH, c.offsetHeight); }); // tallest cluster (for vertical fit)
      setDims({ start, end, width, maxH, height: (end - start) + window.innerHeight });
    };
    measure();
    const t = setTimeout(measure, 400); // re-measure once fonts settle
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, [desktop]);

  // Scroll → pan (focus interpolates first→last centre) + center-focus + active-stage + discharge.
  useEffect(() => {
    if (!desktop || dims.height <= 0) return undefined;
    let raf = 0, chargedLocal = false, lastStage = -1;
    const loop = () => {
      const section = sectionRef.current, track = trackRef.current, zoom = zoomRef.current;
      if (section && track && zoom) {
        const vw = window.innerWidth, vh = window.innerHeight;
        const total = dims.height - vh;
        const rectTop = section.getBoundingClientRect().top;
        const p = total > 0 ? Math.min(1, Math.max(0, -rectTop / total)) : 0;

        // Whole-track zoom. At both ends we're zoomed OUT to an overview (every cluster
        // visible, centred on the middle); through the middle we sit at 1:1 and pan the
        // focus across the clusters. The zoom scales about the viewport centre, so the
        // focused point stays dead-centre at any scale (panX = vw/2 - focus).
        const trackW = dims.width || vw;
        const maxH = dims.maxH || 1;
        // Peak (pan-phase) scale: 1:1, but shrink just enough to keep the tallest cluster
        // inside the band on short viewports (so cards are never clipped top/bottom).
        const bandTop = 224, bandBottom = vh - 24;          // matches the track's top-56 / bottom-6
        const availH = Math.max(160, bandBottom - bandTop);
        const peakScale = Math.max(0.5, Math.min(1, (availH * 0.96) / maxH));
        // Overview scale: small enough to show EVERY cluster across the width, and clearly
        // below the peak so it reads as zoomed-out. Adapts to both axes.
        const fitAll = (vw * 0.9) / trackW;
        const sOverview = Math.max(0.26, Math.min(fitAll, peakScale * 0.82));
        // Anchor the zoom to the band centre so cards grow/shrink in place (no vertical drift).
        zoom.style.transformOrigin = `50% ${Math.round((bandTop + bandBottom) / 2)}px`;
        const mid = (dims.start + dims.end) / 2;
        const IN = 0.12, OUT = 0.88;
        let scale, focus;
        if (p < IN) {                                   // zoom in: overview -> cluster 1
          const t = easeOutCubic(p / IN);
          scale = sOverview + (peakScale - sOverview) * t;
          focus = mid + (dims.start - mid) * t;
        } else if (p > OUT) {                           // zoom out: cluster 5 -> overview
          const t = easeOutCubic((p - OUT) / (1 - OUT));
          scale = peakScale + (sOverview - peakScale) * t;
          focus = dims.end + (mid - dims.end) * t;
        } else {                                        // pan: cluster 1 -> cluster 5 at peak scale
          scale = peakScale;
          focus = dims.start + ((p - IN) / (OUT - IN)) * (dims.end - dims.start);
        }
        zoom.style.transform = `scale(${scale.toFixed(4)})`;
        track.style.transform = `translate3d(${(vw / 2 - focus).toFixed(1)}px,0,0)`;

        // Entrance fade: the panel materialises as the section scrolls up into the pin.
        const entrance = Math.min(1, Math.max(0, 1 - rectTop / (vh * 0.6)));
        if (stickyRef.current) stickyRef.current.style.opacity = entrance.toFixed(3);

        // Center-focus dimming is tied to how zoomed-in we are: 0 at the overview (all
        // clusters bright), full during the 1:1 pan (neighbours fade, blur and shrink).
        const focusStrength = peakScale > sOverview
          ? Math.max(0, Math.min(1, (scale - sOverview) / (peakScale - sOverview)))
          : 1;
        const clusters = track.querySelectorAll('[data-cluster]');
        let best = 0, bestDist = Infinity;
        clusters.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          const dist = Math.abs(r.left + r.width / 2 - vw / 2);
          const dim = Math.min(1, dist / (vw * 0.42)) * focusStrength;
          el.style.opacity = String(Math.max(0.14, 1 - dim * 1.15));
          el.style.transform = `scale(${(1 - dim * 0.12).toFixed(3)})`;
          el.style.filter = dim > 0.45 ? `blur(${((dim - 0.45) * 5).toFixed(1)}px)` : '';
          if (dist < bestDist) { bestDist = dist; best = i; }
        });
        if (best !== lastStage) { lastStage = best; setStage(best); }

        if (p > 0.85 && !chargedLocal) { chargedLocal = true; setCharged(true); setFlashKey((k) => k + 1); }
        else if (p < 0.8 && chargedLocal) { chargedLocal = false; setCharged(false); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [desktop, dims]);

  // Mobile / no-hover: stacked stages (scroll-jacking feels broken on touch).
  if (!desktop) {
    return (
      <section className="bg-background py-20">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
          <p className="text-[13px] uppercase tracking-[0.2em] text-primary font-semibold mb-3 reveal">A closer look</p>
          <h2 className="text-[30px] font-extrabold tracking-[-0.02em] leading-tight mb-10 reveal">The whole workflow.</h2>
          <div className="space-y-12">
            {STAGES.map((st, i) => (
              <div key={st.label} className="reveal">
                <div className="flex items-baseline gap-3 mb-3">
                  <span className="font-mono text-[12px] text-outline">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="text-[20px] font-bold text-on-surface">{st.label}</h3>
                </div>
                <p className="text-[14px] text-on-surface-variant mb-5 max-w-md">{st.desc}</p>
                <div className="grid gap-4">{st.cards.map((c) => <StageCard key={c.title} c={c} />)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Desktop: pinned panning node-graph.
  return (
    <section ref={sectionRef} data-no-cursor style={{ height: dims.height ? `${dims.height}px` : '300vh' }} className="relative bg-background">
      <div ref={stickyRef} className="sticky top-0 h-screen overflow-hidden">
        {/* Grid pattern behind the orb + cards (theme-aware via --grid-line-strong),
            masked to a soft centre so it fades out toward the section edges. */}
        <div
          className="absolute inset-0 grid-bg-strong pointer-events-none z-0"
          style={{
            WebkitMaskImage: 'radial-gradient(circle at center, black, transparent 72%)',
            maskImage: 'radial-gradient(circle at center, black, transparent 72%)',
          }}
        />

        {/* Static branded centrepiece (the ScoutSaaS orb) — the cards pan around it.
            Orb matches the theme: light (white) orb in light mode, dark (black) orb in dark mode. */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 translate-y-[40px]">
          <div className="absolute w-[620px] h-[620px] max-w-[78vw] rounded-full" style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.10), transparent 66%)' }} />
          <img
            src="/scoutsaas_orb_white.webp"
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className="block dark:hidden w-[440px] max-w-[52vw] drop-shadow-[0_40px_90px_rgba(20,20,20,0.18)] select-none"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
          <img
            src="/scoutsaas_orb_black.webp"
            alt=""
            aria-hidden="true"
            loading="eager"
            decoding="async"
            className="hidden dark:block w-[440px] max-w-[52vw] drop-shadow-[0_40px_90px_rgba(0,0,0,0.5)] select-none"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        </div>

        {/* Stage header — updates live as you scroll. Sits at top-24 so it clears the
            sticky nav (h-16) that's pinned above this section. */}
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-20 w-[min(900px,92vw)] rounded-2xl border border-outline-variant bg-surface/85 backdrop-blur-md px-6 py-4 shadow-[0_20px_50px_-30px_rgba(20,20,20,0.2)]">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 text-[12px]">
              <span className="font-mono uppercase tracking-[0.2em] text-outline">Stage {String(stage + 1).padStart(2, '0')} / {N}</span>
              <span className="inline-flex items-center gap-1 text-success font-mono uppercase tracking-wider"><span className="w-1.5 h-1.5 rounded-full bg-success" />Live</span>
              <span className="text-on-surface font-bold text-[15px] ml-1">{STAGES[stage].label}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {STAGES.map((_, i) => <span key={i} className={`h-2.5 rounded-full transition-all duration-300 ${i === stage ? 'w-9 bg-primary' : 'w-2.5 bg-outline'}`} />)}
            </div>
          </div>
          <p className="text-[13px] text-on-surface-variant mt-2 leading-relaxed">{STAGES[stage].desc}</p>
        </div>

        {/* Zoom layer (scales the whole track about the viewport centre) wrapping the
            panning track. The track sits in the lower band (top-56) so its cards never
            collide with the stage header pinned up top. */}
        <div ref={zoomRef} className="absolute inset-0 z-[5] will-change-transform" style={{ transformOrigin: 'center 60%' }}>
          <div ref={trackRef} className="absolute left-0 right-0 top-56 bottom-6 flex items-center gap-[12vw] will-change-transform">
            {STAGES.map((st) => (
              <div key={st.label} data-cluster className="shrink-0 flex flex-col gap-4 will-change-[transform,opacity]">
                {st.cards.map((c) => <StageCard key={c.title} c={c} />)}
              </div>
            ))}
          </div>
        </div>

        {/* Discharge — a soft bloom behind the cards + a 'fully charged' pill */}
        {charged && (
          <>
            <div key={flashKey} className="discharge-flash absolute left-1/2 top-1/2 w-[70vw] h-[70vw] rounded-full pointer-events-none z-[2]"
              style={{ background: 'radial-gradient(circle, rgba(99,102,241,.20), transparent 60%)' }} />
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[16] inline-flex items-center gap-1.5 text-[12px] font-semibold text-primary bg-surface/85 border border-outline-variant rounded-full px-3 py-1 shadow-sm">
              <span className="material-symbols-outlined text-[16px]">bolt</span> fully charged
            </div>
          </>
        )}
      </div>
    </section>
  );
}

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
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaError, setCaptchaError] = useState(false);
  const isSignup = mode === 'signup';
  const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;

  const field =
    'w-full bg-surface border border-outline-variant rounded-xl px-4 py-3 text-[14px] text-on-surface ' +
    'placeholder:text-outline outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition';

  async function submit(e) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (isSignup && !agreed) { setError('Please accept the Terms and Privacy Policy to continue.'); return; }
    if (turnstileSiteKey && !captchaToken) {
      setError(captchaError
        ? 'Human verification couldn’t load. Refresh the page and try again — if it persists, contact support.'
        : 'Please complete the “I’m human” check below.');
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        await registerWithEmail(email.trim(), name.trim(), password, captchaToken);
        setNotice('Almost there — check your inbox for a link to verify your email and activate your account.');
        setPassword('');
      } else {
        await loginWithEmail(email.trim(), password, captchaToken);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      resetTurnstile(); // tokens are single-use — get a fresh one for the retry
      setCaptchaToken(null);
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next) { setMode(next); setError(null); setNotice(null); }

  return (
    <form onSubmit={submit} className="bg-surface border border-outline-variant rounded-2xl p-6 shadow-[0_20px_50px_-24px_rgba(20,20,20,0.25)]">
      <div className="flex gap-1 p-1 rounded-full bg-surface-container-high mb-5 text-[13px] font-semibold">
        <button type="button" onClick={() => switchMode('signup')}
          className={`flex-1 py-2 rounded-full transition ${isSignup ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-variant'}`}>
          Create account
        </button>
        <button type="button" onClick={() => switchMode('signin')}
          className={`flex-1 py-2 rounded-full transition ${!isSignup ? 'bg-surface text-on-surface shadow-sm' : 'text-on-surface-variant'}`}>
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
        <label className="flex items-start gap-2 mt-3 text-[12px] text-on-surface-variant cursor-pointer select-none">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-primary" />
          <span>I agree to the <Link to="/terms" target="_blank" className="text-primary hover:underline">Terms</Link> and <Link to="/privacy" target="_blank" className="text-primary hover:underline">Privacy Policy</Link>.</span>
        </label>
      )}
      {!isSignup && (
        <div className="mt-2 text-right">
          <Link to="/forgot-password" className="text-[12px] text-on-surface-variant hover:text-primary transition">Forgot password?</Link>
        </div>
      )}

      <Turnstile
        siteKey={turnstileSiteKey}
        onToken={(t) => { setCaptchaToken(t); if (t) setCaptchaError(false); }}
        onError={() => setCaptchaError(true)}
      />
      {captchaError && (
        <div className="mt-2 text-[12px] text-secondary flex items-center justify-center gap-2">
          <span>Couldn’t load the “I’m human” check.</span>
          <button
            type="button"
            onClick={() => { setCaptchaError(false); resetTurnstile(); }}
            className="font-semibold text-primary hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {error && <div className="mt-4 text-[13px] text-error bg-error/10 border border-error/30 rounded-xl px-3 py-2">{error}</div>}
      {notice && <div className="mt-4 text-[13px] text-success bg-success/10 border border-success/30 rounded-xl px-3 py-2">{notice}</div>}

      <button type="submit" disabled={busy}
        className="w-full mt-4 py-3.5 rounded-full text-[13px] font-semibold uppercase tracking-widest bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition inline-flex items-center justify-center gap-2">
        {busy && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
        {isSignup ? 'Create account' : 'Sign in'}
      </button>

      <div className="flex items-center gap-3 my-4 text-[11px] text-outline uppercase tracking-widest">
        <span className="flex-1 h-px bg-outline-variant" />or<span className="flex-1 h-px bg-outline-variant" />
      </div>
      <button type="button" onClick={login}
        className="w-full py-3.5 rounded-full border border-outline-variant bg-surface text-on-surface text-[13px] font-semibold hover:bg-surface-container-high transition inline-flex items-center justify-center gap-3">
        <span className="material-symbols-outlined text-[20px]">login</span>
        Continue with Google
      </button>
    </form>
  );
}

// Magnetic CTA — the button eases toward the cursor while hovered, then springs back (a
// premium micro-interaction in the spirit of the invoko reference). No-op on touch.
function Btn({ to, children, variant = 'solid', onClick }) {
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current;
    if (!el || window.matchMedia('(hover: none)').matches) return;
    const r = el.getBoundingClientRect();
    el.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.3}px, ${(e.clientY - (r.top + r.height / 2)) * 0.45}px)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ''; };
  const base = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-[14px] font-semibold transition-[background,transform,opacity] duration-200 ease-out will-change-transform';
  const styles = variant === 'solid'
    ? 'bg-inverse-surface text-inverse-on-surface hover:opacity-90'
    : 'border border-outline-variant text-on-surface hover:bg-surface';
  return <a ref={ref} href={to} onClick={onClick} onPointerMove={move} onPointerLeave={reset} className={`${base} ${styles}`}>{children}</a>;
}

export default function LoginPage() {
  // Live pricing (admin-edited prices + any active offer); falls back to the static tiers.
  const [pricing, setPricing] = useState(null);
  useEffect(() => { api.getPricing().then(setPricing).catch(() => {}); }, []);
  const offer = pricing?.activeOffer || null;

  // Reveal-on-scroll: fade/slide elements with the `reveal` class in as they enter view.
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('reveal-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="min-h-screen w-full bg-background text-on-surface antialiased overflow-x-clip" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <GlassCursor />
      {/* Nav */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-background/85 border-b border-outline-variant">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandMark size={32} className="rounded-lg" />
            <span className="text-[17px] font-extrabold tracking-tight">ScoutSaaS</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-[14px] text-on-surface-variant">
            <a href="#how" className="hover:text-on-surface transition">How it works</a>
            <a href="#features" className="hover:text-on-surface transition">Features</a>
            <a href="#pricing" className="hover:text-on-surface transition">Pricing</a>
            <a href="#faq" className="hover:text-on-surface transition">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <a href="#get-started" className="hidden sm:inline text-[14px] font-medium text-on-surface-variant hover:text-on-surface transition">Sign in</a>
            <Btn to="#get-started">Get started</Btn>
          </div>
        </div>
      </header>

      {/* Hero — interactive DotField background; the normal cursor shows here (data-no-cursor) */}
      <section data-no-cursor className="relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <DotField dotRadius={1.7} dotSpacing={18} bulgeStrength={60} glowRadius={150} cursorRadius={380} cursorForce={0.1} bulgeOnly gradientFrom="rgba(168,85,247,0.55)" gradientTo="rgba(180,151,207,0.45)" glowColor="rgba(255,255,255,0)" />
        </div>
        <div className="relative z-10 max-w-[1180px] mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-16 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface border border-outline-variant text-[12px] font-medium text-on-surface-variant mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            B2B Lead Engine · now in beta
          </div>
          <h1 className="text-[40px] sm:text-[56px] lg:text-[62px] font-extrabold leading-[1.02] tracking-[-0.02em]">
            Find the clients<br />who <span className="italic font-bold text-primary">actually need you.</span>
          </h1>
          <p className="text-[17px] sm:text-[19px] text-on-surface-variant mt-6 max-w-xl leading-relaxed">
            ScoutSaaS finds local businesses with a weak web presence, audits them with AI, and helps you reach out — from your own inbox. Freelancers and agencies, from cold city to signed client in one workspace.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Btn to="#get-started">Start free — no card</Btn>
            <Btn to="#how" variant="ghost">See how it works</Btn>
          </div>
          <div className="mt-7 flex items-center gap-6 text-[13px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-success">check_circle</span>Free starter credits</span>
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-primary">bolt</span>Send from your Gmail</span>
          </div>
        </div>

        {/* Product preview mockup */}
        <div className="relative">
          <div className="absolute -inset-6 bg-primary/[0.06] rounded-[2rem] blur-2xl" />
          <div className="relative bg-surface border border-outline-variant rounded-2xl shadow-[0_30px_70px_-30px_rgba(20,20,20,0.3)] overflow-hidden">
            <div className="flex items-center gap-2 px-4 h-10 border-b border-outline-variant">
              <span className="w-2.5 h-2.5 rounded-full bg-outline-variant" /><span className="w-2.5 h-2.5 rounded-full bg-outline-variant" /><span className="w-2.5 h-2.5 rounded-full bg-outline-variant" />
              <span className="ml-2 text-[12px] text-outline font-mono">Delhi · Dentists</span>
            </div>
            <div className="p-4 space-y-2.5">
              {[
                { n: 'Smile Studio Dental', s: 92, t: 'No HTTPS · no mobile' },
                { n: 'CityCare Clinic', s: 74, t: 'Weak SEO · no schema' },
                { n: 'Bright Orthodontics', s: 58, t: 'Outdated site' },
              ].map((r) => (
                <div key={r.n} className="flex items-center gap-3 p-3 rounded-xl border border-outline-variant hover:border-outline transition">
                  <div className="w-9 h-9 rounded-lg bg-surface-container-high flex items-center justify-center text-primary font-bold text-sm shrink-0">{r.n[0]}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold truncate">{r.n}</div>
                    <div className="text-[11px] text-outline truncate">{r.t}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[15px] font-extrabold text-primary">{r.s}</div>
                    <div className="text-[9px] uppercase tracking-wider text-outline">opportunity</div>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-center gap-2 mt-1 py-2 rounded-xl bg-inverse-surface text-inverse-on-surface text-[12px] font-semibold">
                <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                Generate outreach
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* Trusted by */}
      <section className="border-y border-outline-variant bg-surface/60">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-8">
          <p className="text-center text-[12px] uppercase tracking-[0.2em] text-outline mb-6">Built for the agencies winning local clients</p>
          <BrandMarquee items={TRUSTED_BY} />
        </div>
      </section>

      {/* Proof numbers — count up from zero on scroll */}
      <StatBand />

      {/* How it works */}
      <section id="how" className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl mb-14">
          <p className="text-[13px] uppercase tracking-[0.2em] text-primary font-semibold mb-3">How it works</p>
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">From a cold city to a warm client, in three steps.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-10">
          {STEPS.map((s, i) => (
            <div key={s.n} className="border-t border-on-surface pt-5 reveal" style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="text-[14px] font-mono text-outline mb-3">{s.n}</div>
              <h3 className="text-[20px] font-bold mb-2.5">{s.title}</h3>
              <p className="text-[15px] text-on-surface-variant leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-surface border-y border-outline-variant">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="max-w-2xl mb-14 reveal">
            <p className="text-[13px] uppercase tracking-[0.2em] text-primary font-semibold mb-3">Why ScoutSaaS</p>
            <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">Everything between finding a lead and closing it.</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-10">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="flex gap-4 reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                <div className="w-11 h-11 rounded-xl bg-surface-container-high flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-primary">{f.icon}</span>
                </div>
                <div>
                  <h3 className="text-[18px] font-bold mb-1.5">{f.title}</h3>
                  <p className="text-[15px] text-on-surface-variant leading-relaxed">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A closer look — pinned node-graph: scroll to pan stages, orb core, discharge */}
      <WorkflowScroll />

      {/* Statement interlude — always-dark band that breaks up the page in both themes */}
      <section className="bg-[#0c0d10] text-white border-y border-outline-variant">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-24 sm:py-32 text-center">
          <p className="text-[13px] uppercase tracking-[0.2em] text-[#9aa0ff] font-semibold mb-5 reveal">Why it works</p>
          <h2 className="text-[30px] sm:text-[44px] lg:text-[52px] font-extrabold tracking-[-0.02em] leading-[1.08] max-w-4xl mx-auto reveal">
            Bought lead lists are stale and everyone gets the same names.<br className="hidden sm:block" />
            <span className="text-white/45">ScoutSaaS finds the businesses that </span><span className="text-[#9aa0ff]">actually need you</span><span className="text-white/45"> — and shows them to almost no one else.</span>
          </h2>
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl mx-auto reveal">
            {[['≤ 3', 'users per business, ever'], ['17', 'niches, by city'], ['1', 'credit per AI action'], ['100%', 'contactable leads']].map(([n, l]) => (
              <div key={l}>
                <div className="text-[34px] sm:text-[40px] font-extrabold text-white leading-none">{n}</div>
                <div className="text-[12px] text-white/45 mt-2 leading-snug">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl mb-12 reveal">
          <p className="text-[13px] uppercase tracking-[0.2em] text-primary font-semibold mb-3">Loved by operators</p>
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">Freelancers and agencies, closing more.</h2>
        </div>
        <div className="columns-1 md:columns-2 lg:columns-3 gap-5 [column-fill:_balance]">
          {REVIEWS.map((r, i) => (
            <figure key={r.name} className="reveal break-inside-avoid mb-5 rounded-2xl border border-outline-variant bg-surface p-6 shadow-[0_20px_50px_-34px_rgba(20,20,20,0.25)]" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
              <div className="flex gap-0.5 mb-3 text-warning">
                {Array.from({ length: 5 }).map((_, s) => <span key={s} className="material-symbols-outlined icon-filled text-[16px]">star</span>)}
              </div>
              <blockquote className="text-[15px] text-on-surface leading-relaxed mb-5">“{r.quote}”</blockquote>
              <figcaption className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-surface-container-high text-primary font-bold text-[13px] flex items-center justify-center">{r.initials}</span>
                <span>
                  <span className="block text-[14px] font-semibold text-on-surface">{r.name}</span>
                  <span className="block text-[12px] text-outline">{r.role}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Pricing teaser (beta discount framing) */}
      <section id="pricing" className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl mb-12 reveal">
          <p className="text-[13px] uppercase tracking-[0.2em] text-primary font-semibold mb-3">Pricing</p>
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">Plans that scale with your outreach.</h2>
          <p className="text-[16px] text-on-surface-variant mt-4">Start free. Every plan includes a monthly credit allowance — auto top-up only kicks in if you run out. Cancel anytime.</p>
        </div>
        {offer && (
          <div className="mb-6 reveal flex items-center justify-center gap-2 rounded-2xl border border-secondary/40 bg-secondary/10 px-5 py-3 text-[14px] font-semibold text-secondary">
            <span className="material-symbols-outlined text-[18px]">local_offer</span>
            {offer.label ? `${offer.label}: ` : ''}{offer.percentOff}% off all plans{offer.endsAt ? ` — ends ${new Date(offer.endsAt).toLocaleDateString()}` : ''}
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { name: 'Free', price: '$0', period: '', credits: '50 credits / mo', note: 'Try the full loop', feats: ['Find + audit + draft', 'No card required'], cta: 'Start free', highlight: false, badge: null },
            { name: 'Freelancer', price: '$15', period: '/mo', credits: '500 credits / mo', note: 'Solo freelancers', feats: ['Send from your own Gmail', 'CRM pipeline', '1 seat'], cta: 'Start Freelancer', highlight: false, badge: null },
            { name: 'Pro', price: '$39', period: '/mo', credits: '2,000 credits / mo', note: 'Full-time outbound', feats: ['Follow-up automation', 'Bulk campaigns', '2 seats'], cta: 'Start Pro', highlight: true, badge: 'Most popular' },
            { name: 'Agency', price: '$99', period: '/mo', credits: '8,000 credits / mo', note: 'Agencies', feats: ['Team workspace', '5 seats', 'Bulk campaigns'], cta: 'Start Agency', highlight: false, badge: null },
            { name: 'Scale', price: '$249', period: '/mo', credits: '25,000 credits / mo', note: 'Outbound at scale', feats: ['API + MCP access', 'White-label', 'Priority processing'], cta: 'Start Scale', highlight: false, badge: 'Best value' },
          ].map((p, i) => {
            const apiPlan = pricing?.plans?.find((pl) => pl.code === p.name.toUpperCase());
            const baseCents = apiPlan ? apiPlan.priceUsdCents : null;
            const credits = apiPlan ? `${apiPlan.monthlyCredits.toLocaleString()} credits / mo` : p.credits;
            const basePrice = baseCents != null ? fmtUsd(baseCents) : p.price;
            const discounted = (offer && baseCents != null && baseCents > 0)
              ? fmtUsd(Math.round((baseCents * (100 - offer.percentOff)) / 100)) : null;
            return (
            <div key={p.name} style={{ transitionDelay: `${i * 70}ms` }} className={`reveal relative rounded-2xl p-6 border flex flex-col ${p.highlight ? 'border-on-surface bg-surface shadow-[0_24px_60px_-30px_rgba(20,20,20,0.35)]' : 'border-outline-variant bg-surface/70'}`}>
              {p.badge && (
                <div className={`inline-block text-[10px] font-bold uppercase tracking-wider rounded-full px-2 py-0.5 mb-3 self-start ${p.highlight ? 'text-primary bg-primary/10' : 'text-secondary bg-secondary/10'}`}>{p.badge}</div>
              )}
              <div className="text-[15px] font-bold">{p.name}</div>
              <div className="text-[12px] text-outline mb-3">{p.note}</div>
              <div className="flex items-end gap-1.5 mb-1">
                {discounted && <span className="text-[16px] text-outline line-through mb-1">{basePrice}</span>}
                <span className="text-[30px] font-extrabold leading-none">{discounted || basePrice}</span>
                {p.period && <span className="text-[13px] text-outline mb-0.5">{p.period}</span>}
              </div>
              <div className="text-[13px] text-on-surface-variant mb-4">{credits}</div>
              <ul className="space-y-1.5 mb-6">
                {p.feats.map((f) => (
                  <li key={f} className="flex items-start gap-1.5 text-[12px] text-on-surface-variant">
                    <span className="material-symbols-outlined text-[14px] text-primary mt-0.5">check</span>{f}
                  </li>
                ))}
              </ul>
              <a href="#get-started" className={`mt-auto block text-center py-2.5 rounded-full text-[12px] font-semibold transition ${p.highlight ? 'bg-primary text-white hover:bg-primary/90' : 'border border-outline-variant hover:bg-surface'}`}>{p.cta}</a>
            </div>
            );
          })}
        </div>
        <p className="text-[13px] text-outline mt-5 reveal">Every plan includes a monthly credit allowance. Out of credits mid-month? Auto top-up at <span className="text-on-surface-variant font-semibold">$20 / 200 credits</span> ($0.10 each). Annual plans save ~17%.</p>

        {/* What your credits buy — concrete per-action rates so credits feel tangible */}
        <div className="mt-16 reveal">
          <div className="flex items-end justify-between flex-wrap gap-3 mb-7">
            <div>
              <p className="text-[12px] uppercase tracking-[0.2em] text-outline font-semibold mb-2">Credit usage</p>
              <h3 className="text-[24px] sm:text-[28px] font-extrabold tracking-[-0.02em]">What your credits buy</h3>
            </div>
            <p className="text-[14px] text-on-surface-variant max-w-sm sm:text-right">Mix and match however you like — these are the per-action rates. Finding and browsing leads is always free.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 rounded-2xl border border-outline-variant overflow-hidden bg-surface/60">
            {CREDIT_ACTIONS.map((a) => (
              <div key={a.title} className="p-6 border-b border-r border-outline-variant flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-primary text-[20px]">{a.icon}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-[15px] font-bold leading-tight">{a.title}</h4>
                    <span className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold border ${a.free ? 'text-success border-success/30 bg-success/10' : 'text-secondary border-secondary/30 bg-secondary/10'}`}>{a.cost}</span>
                  </div>
                  <p className="text-[13px] text-on-surface-variant mt-1 leading-relaxed">{a.note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trust strip */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-outline-variant overflow-hidden bg-surface/60 reveal">
          {BILLING_TRUST.map((t) => (
            <div key={t.title} className="p-5 sm:p-6 border-b border-r border-outline-variant flex items-start gap-3">
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0">{t.icon}</span>
              <div>
                <div className="text-[13px] font-bold">{t.title}</div>
                <div className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">{t.note}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-surface border-y border-outline-variant">
        <div className="max-w-[760px] mx-auto px-5 sm:px-8 py-20 sm:py-24">
          <h2 className="text-[28px] sm:text-[36px] font-extrabold tracking-[-0.02em] mb-10">Questions, answered.</h2>
          <div className="divide-y divide-outline-variant">
            {FAQS.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex items-center justify-between cursor-pointer list-none text-[17px] font-semibold">
                  {f.q}
                  <span className="material-symbols-outlined text-outline group-open:rotate-45 transition">add</span>
                </summary>
                <p className="text-[15px] text-on-surface-variant leading-relaxed mt-3">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Get started (auth) */}
      <section id="get-started" className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div>
          <h2 className="text-[34px] sm:text-[46px] font-extrabold tracking-[-0.02em] leading-[1.05]">Your next client is one search away.</h2>
          <p className="text-[17px] text-on-surface-variant mt-5 max-w-md leading-relaxed">Create your free workspace, run your first extraction in under a minute, and see who in your city needs what you sell.</p>
          <div className="mt-7 flex items-center gap-6 text-[13px] text-on-surface-variant">
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-success">verified</span>25 free credits</span>
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-primary">lock</span>No card required</span>
          </div>
        </div>
        <div className="w-full max-w-md justify-self-center lg:justify-self-end">
          <AuthForm />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-outline-variant">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-outline">
          <span>© {' '}ScoutSaaS — B2B Lead Engine</span>
          <div className="flex items-center gap-6">
            <Link to="/guide" className="hover:text-on-surface transition">Guide</Link>
            <Link to="/terms" className="hover:text-on-surface transition">Terms</Link>
            <Link to="/privacy" className="hover:text-on-surface transition">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
