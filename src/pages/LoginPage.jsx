import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';

/*
 * Public marketing landing page (v2 — light editorial theme, inspired by the
 * noteworthy.studio direction). Self-contained light styling so it does NOT affect the
 * dark in-app theme. Reuses the existing auth (Google + email/password).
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
  { q: 'How does pricing work?', a: 'Prepaid credits. A search costs a couple of credits (refunded if it finds nothing new); audits, outreach, and proposals cost one each. You start with free credits.' },
  { q: 'Is my data safe?', a: 'Your Gmail tokens are encrypted at rest, outreach is rate-limited and suppression-checked, and you can export or delete your data anytime.' },
];

// Placeholder agency wordmarks — swap for real, confirmed client logos once deals are signed.
const TRUSTED_BY = ['Northbeam', 'Pixelforge', 'Loomwork', 'Vellum', 'Forge Labs', 'Studio Kern', 'Halcyon', 'Brightwork'];

// Circular follower that inverts whatever's beneath it (white→black, black→white) via
// mix-blend-difference. Physics: position is lerped toward the pointer; a scroll-velocity
// term (accumulated from scroll deltas, friction-decayed each frame) drives a spring on the
// scale — so it swells while you scroll and eases back to a dot when you stop. Touch skips it.
function BlendCursor() {
  const ref = useRef(null);
  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(hover: none)').matches) return undefined;
    const el = ref.current;
    const BASE = 140;            // element is rendered at 140px and only ever scaled DOWN,
    const IDLE = 0.22;           // so it stays pixel-crisp at every size (no upscaling blur).
    let raf = 0;
    let x = window.innerWidth / 2, y = window.innerHeight / 2, tx = x, ty = y;
    let scale = IDLE, vel = 0, lastY = window.scrollY;
    const onMove = (e) => { tx = e.clientX; ty = e.clientY; };
    const onScroll = () => { vel += Math.abs(window.scrollY - lastY); lastY = window.scrollY; };
    const loop = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;                  // smooth follow
      vel *= 0.86;                                                // friction
      const target = IDLE + Math.min(vel * 0.004, 1 - IDLE);     // swell with scroll speed, cap at 1.0 (=140px, native)
      scale += (target - scale) * 0.14;                          // springy ease back to a dot
      if (el) el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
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
      className="hidden lg:block fixed top-0 left-0 w-[140px] h-[140px] rounded-full bg-white mix-blend-difference pointer-events-none z-[9999]"
      style={{ willChange: 'transform' }}
    />
  );
}

// Seamless infinite logo roll — two identical groups, translateX(-50%) loops with no jump.
function BrandMarquee({ items }) {
  const Group = () => (
    <ul className="flex items-center gap-x-14 pr-14 shrink-0">
      {items.map((name, i) => (
        <li key={i} className="text-[20px] font-bold tracking-tight text-[#8a877d] whitespace-nowrap">{name}</li>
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

// Detailed capability cards for the horizontally-scrollable "closer look" widget.
const CAPABILITIES = [
  { tag: 'Discover', title: 'Real businesses, never stale lists', body: 'Type a city and pick from 17 niches. Each run pulls live local businesses from OpenStreetMap and keeps only the ones you can actually reach.', points: ['Up to 20 leads per run', 'Email / phone / website filter', 'No duplicate lists across users'] },
  { tag: 'Audit', title: 'AI scores the opportunity', body: 'One click measures a site’s real facts and turns them into six 0–100 scores plus a ranked list of gaps you can pitch against.', points: ['Website · SEO · mobile · social', 'Ranked gaps + recommended fixes', 'Grounded in measured facts'] },
  { tag: 'Outreach', title: 'Messages that cite real gaps', body: 'Generate channel-specific outreach in your voice that references 2–3 concrete findings from the audit. Edit anything before it goes.', points: ['Email · LinkedIn · WhatsApp', 'Cites the lead’s actual gaps', 'Signed with your name'] },
  { tag: 'Send', title: 'From your own Gmail', body: 'Connect once and outreach sends as you — far better deliverability than a shared domain, and replies land in your normal inbox.', points: ['Sends as you', 'Suppression + cooldown checks', 'Opt-out handled automatically'] },
  { tag: 'Follow up', title: 'Cadence that stops on a reply', body: 'A Day 3 / 7 / 14 nudge sequence runs itself and cancels the instant a prospect replies — detected automatically from your inbox.', points: ['Auto reply-detection', 'Cancels on reply', 'No manual chasing'] },
  { tag: 'Close', title: 'CRM + shareable proposals', body: 'Track every lead New → Won with notes and a timeline, then turn an audit into a client-ready proposal behind a public link.', points: ['Pipeline + activity timeline', 'AI-drafted proposal', 'No-login share link'] },
  { tag: 'Scale', title: 'Bulk auto-send', body: 'Queue up to 200 leads and a background worker analyses, drafts and sends each one — pausing cleanly on daily caps or low credits.', points: ['Hands-off outreach', 'Daily-cap aware', 'Emails you when done'] },
  { tag: 'Measure', title: 'Analytics + API access', body: 'See a funnel from discovered → won, and drive the whole engine programmatically from Claude or your own scripts via MCP.', points: ['Conversion funnel', 'MCP / API tools', 'Built for power users'] },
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
        <button onClick={() => nudge(-1)} aria-label="Scroll left" className="w-10 h-10 rounded-full border border-[#dcd8ce] flex items-center justify-center hover:bg-white transition">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </button>
        <button onClick={() => nudge(1)} aria-label="Scroll right" className="w-10 h-10 rounded-full border border-[#dcd8ce] flex items-center justify-center hover:bg-white transition">
          <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
        </button>
      </div>
    </div>
  );
}

// Lightning-style wire path (normalized via pathLength=1; stretched to full width by the SVG).
const WIRE_PATH = (() => {
  let d = 'M0 30';
  for (let x = 40; x < 1000; x += 40) d += ` L${x} ${(x / 40) % 2 ? 12 : 48}`;
  return d + ' L1000 30';
})();

function WorkflowCard({ c }) {
  return (
    <article className="snap-start shrink-0 w-[300px] sm:w-[340px] bg-white border border-[#e7e4dc] rounded-2xl p-6 flex flex-col">
      <span className="inline-block self-start text-[11px] font-bold uppercase tracking-wider text-[#4F46E5] bg-[#4F46E5]/10 rounded-full px-2.5 py-1 mb-4">{c.tag}</span>
      <h3 className="text-[19px] font-bold leading-snug mb-2.5">{c.title}</h3>
      <p className="text-[14px] text-[#5a5a5a] leading-relaxed mb-5">{c.body}</p>
      <ul className="space-y-2 mt-auto">
        {c.points.map((p) => (
          <li key={p} className="flex items-center gap-2 text-[13px] text-[#3a3a3a]">
            <span className="material-symbols-outlined text-[16px] text-[#4F46E5]">check_circle</span>{p}
          </li>
        ))}
      </ul>
    </article>
  );
}

// Desktop: a pinned section where scrolling DOWN drives the cards sideways, while an electric
// wire charges (left→right) with scroll progress and DISCHARGES a lingering burst at the end.
// Touch/mobile falls back to a normal horizontal swipe (scroll-jacking is bad on touch).
function WorkflowScroll({ items }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const wireRef = useRef(null);
  const [desktop, setDesktop] = useState(false);
  const [dims, setDims] = useState({ maxX: 0, height: 0 });
  const [charged, setCharged] = useState(false);
  const [flashKey, setFlashKey] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 1024px) and (hover: hover)');
    const apply = () => setDesktop(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // Measure horizontal overflow → section height (the pin lasts that scroll distance).
  useEffect(() => {
    if (!desktop) return undefined;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const maxX = Math.max(0, track.scrollWidth - window.innerWidth + 64);
      setDims({ maxX, height: maxX + window.innerHeight });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [desktop, items.length]);

  // Map scroll progress → horizontal translate + wire charge; trigger discharge at the end.
  useEffect(() => {
    if (!desktop || dims.maxX <= 0) return undefined;
    let raf = 0, chargedLocal = false;
    const loop = () => {
      const section = sectionRef.current, track = trackRef.current, wire = wireRef.current;
      if (section && track) {
        const total = dims.height - window.innerHeight;
        const p = total > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / total)) : 0;
        track.style.transform = `translate3d(${-p * dims.maxX}px,0,0)`;
        if (wire) wire.style.strokeDashoffset = String(1 - p);
        if (p > 0.985 && !chargedLocal) { chargedLocal = true; setCharged(true); setFlashKey((k) => k + 1); }
        else if (p < 0.85 && chargedLocal) { chargedLocal = false; setCharged(false); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [desktop, dims]);

  const header = (
    <div className="max-w-[1180px] mx-auto px-5 sm:px-8 w-full">
      <p className="text-[13px] uppercase tracking-[0.2em] text-[#4F46E5] font-semibold mb-3">A closer look</p>
      <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">The whole workflow — scroll through it.</h2>
    </div>
  );

  if (!desktop) {
    return (
      <section className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="reveal mb-10">{header}</div>
        <HScroll>{items.map((c) => <WorkflowCard key={c.title} c={c} />)}</HScroll>
      </section>
    );
  }

  return (
    <section ref={sectionRef} style={{ height: dims.height ? `${dims.height}px` : '100vh' }} className="relative">
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center bg-[#FAFAF7]">
        <div className="mb-10">{header}</div>
        <div ref={trackRef} className="flex gap-6 px-8 will-change-transform">
          {items.map((c) => <WorkflowCard key={c.title} c={c} />)}
          <div className="shrink-0 w-[40px]" />
        </div>

        {/* Electric wire — charges left→right as you scroll the section */}
        <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="absolute bottom-10 left-0 w-full h-16 pointer-events-none z-[2]">
          <path d={WIRE_PATH} fill="none" stroke="#e7e4dc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path ref={wireRef} d={WIRE_PATH} fill="none" stroke="#4F46E5" strokeWidth="2.6" pathLength="1"
            strokeDasharray="1" strokeDashoffset="1" strokeLinecap="round" strokeLinejoin="round"
            className={charged ? 'wire-buzz' : ''} style={{ filter: 'drop-shadow(0 0 6px rgba(79,70,229,.9))' }} />
        </svg>

        {/* Discharge: one-shot burst (re-keyed each crossing) + a glow that lingers while charged */}
        {charged && (
          <>
            <div key={flashKey} className="discharge-flash absolute left-1/2 top-[55%] w-[70vw] h-[70vw] rounded-full pointer-events-none z-[1]"
              style={{ background: 'radial-gradient(circle, rgba(99,102,241,.5), rgba(34,211,238,.18) 35%, transparent 60%)' }} />
            <div className="absolute inset-x-0 bottom-0 h-48 pointer-events-none z-[1]"
              style={{ background: 'linear-gradient(to top, rgba(79,70,229,.20), transparent)' }} />
            <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-[3] inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4F46E5]">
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
  const isSignup = mode === 'signup';

  const field =
    'w-full bg-white border border-[#e3e0d8] rounded-xl px-4 py-3 text-[14px] text-[#141414] ' +
    'placeholder:text-[#9a968c] outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition';

  async function submit(e) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (isSignup && !agreed) { setError('Please accept the Terms and Privacy Policy to continue.'); return; }
    setBusy(true);
    try {
      if (isSignup) {
        await registerWithEmail(email.trim(), name.trim(), password);
        setNotice('Almost there — check your inbox for a link to verify your email and activate your account.');
        setPassword('');
      } else {
        await loginWithEmail(email.trim(), password);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next) { setMode(next); setError(null); setNotice(null); }

  return (
    <form onSubmit={submit} className="bg-white border border-[#e7e4dc] rounded-2xl p-6 shadow-[0_20px_50px_-24px_rgba(20,20,20,0.25)]">
      <div className="flex gap-1 p-1 rounded-full bg-[#f1efe9] mb-5 text-[13px] font-semibold">
        <button type="button" onClick={() => switchMode('signup')}
          className={`flex-1 py-2 rounded-full transition ${isSignup ? 'bg-white text-[#141414] shadow-sm' : 'text-[#6b6b6b]'}`}>
          Create account
        </button>
        <button type="button" onClick={() => switchMode('signin')}
          className={`flex-1 py-2 rounded-full transition ${!isSignup ? 'bg-white text-[#141414] shadow-sm' : 'text-[#6b6b6b]'}`}>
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
        <label className="flex items-start gap-2 mt-3 text-[12px] text-[#6b6b6b] cursor-pointer select-none">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 accent-[#4F46E5]" />
          <span>I agree to the <Link to="/terms" target="_blank" className="text-[#4F46E5] hover:underline">Terms</Link> and <Link to="/privacy" target="_blank" className="text-[#4F46E5] hover:underline">Privacy Policy</Link>.</span>
        </label>
      )}
      {!isSignup && (
        <div className="mt-2 text-right">
          <Link to="/forgot-password" className="text-[12px] text-[#6b6b6b] hover:text-[#4F46E5] transition">Forgot password?</Link>
        </div>
      )}

      {error && <div className="mt-4 text-[13px] text-[#b42318] bg-[#fef3f2] border border-[#fda29b] rounded-xl px-3 py-2">{error}</div>}
      {notice && <div className="mt-4 text-[13px] text-[#067647] bg-[#ecfdf3] border border-[#abefc6] rounded-xl px-3 py-2">{notice}</div>}

      <button type="submit" disabled={busy}
        className="w-full mt-4 py-3.5 rounded-full text-[13px] font-semibold uppercase tracking-widest bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-50 transition inline-flex items-center justify-center gap-2">
        {busy && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
        {isSignup ? 'Create account' : 'Sign in'}
      </button>

      <div className="flex items-center gap-3 my-4 text-[11px] text-[#9a968c] uppercase tracking-widest">
        <span className="flex-1 h-px bg-[#e7e4dc]" />or<span className="flex-1 h-px bg-[#e7e4dc]" />
      </div>
      <button type="button" onClick={login}
        className="w-full py-3.5 rounded-full border border-[#dcd8ce] bg-white text-[#141414] text-[13px] font-semibold hover:bg-[#f7f5f0] transition inline-flex items-center justify-center gap-3">
        <span className="material-symbols-outlined text-[20px]">login</span>
        Continue with Google
      </button>
    </form>
  );
}

function Btn({ to, children, variant = 'solid', onClick }) {
  const base = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-[14px] font-semibold transition';
  const styles = variant === 'solid'
    ? 'bg-[#141414] text-white hover:bg-[#000]'
    : 'border border-[#dcd8ce] text-[#141414] hover:bg-white';
  return <a href={to} onClick={onClick} className={`${base} ${styles}`}>{children}</a>;
}

export default function LoginPage() {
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
    <div className="min-h-screen w-full bg-[#FAFAF7] text-[#141414] antialiased overflow-x-hidden" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <BlendCursor />
      {/* Nav */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#FAFAF7]/85 border-b border-[#ece9e1]">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#141414] flex items-center justify-center">
              <span className="material-symbols-outlined icon-filled text-[18px] text-white">bolt</span>
            </div>
            <span className="text-[17px] font-extrabold tracking-tight">ScoutSaaS</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-[14px] text-[#5a5a5a]">
            <a href="#how" className="hover:text-[#141414] transition">How it works</a>
            <a href="#features" className="hover:text-[#141414] transition">Features</a>
            <a href="#pricing" className="hover:text-[#141414] transition">Pricing</a>
            <a href="#faq" className="hover:text-[#141414] transition">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <a href="#get-started" className="hidden sm:inline text-[14px] font-medium text-[#5a5a5a] hover:text-[#141414] transition">Sign in</a>
            <Btn to="#get-started">Get started</Btn>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-[1180px] mx-auto px-5 sm:px-8 pt-16 sm:pt-24 pb-16 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 lg:gap-16 items-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#e7e4dc] text-[12px] font-medium text-[#5a5a5a] mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
            B2B Lead Engine · now in beta
          </div>
          <h1 className="text-[40px] sm:text-[56px] lg:text-[62px] font-extrabold leading-[1.02] tracking-[-0.02em]">
            Find the clients<br />who <span className="italic font-bold text-[#4F46E5]">actually need you.</span>
          </h1>
          <p className="text-[17px] sm:text-[19px] text-[#5a5a5a] mt-6 max-w-xl leading-relaxed">
            ScoutSaaS finds local businesses with a weak web presence, audits them with AI, and helps you reach out — from your own inbox. Freelancers and agencies, from cold city to signed client in one workspace.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Btn to="#get-started">Start free — no card</Btn>
            <Btn to="#how" variant="ghost">See how it works</Btn>
          </div>
          <div className="mt-7 flex items-center gap-6 text-[13px] text-[#6b6b6b]">
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-[#067647]">check_circle</span>Free starter credits</span>
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-[#4F46E5]">bolt</span>Send from your Gmail</span>
          </div>
        </div>

        {/* Product preview mockup (light) */}
        <div className="relative">
          <div className="absolute -inset-6 bg-[#4F46E5]/[0.06] rounded-[2rem] blur-2xl" />
          <div className="relative bg-white border border-[#e7e4dc] rounded-2xl shadow-[0_30px_70px_-30px_rgba(20,20,20,0.3)] overflow-hidden">
            <div className="flex items-center gap-2 px-4 h-10 border-b border-[#f0ede6]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#e6e3db]" /><span className="w-2.5 h-2.5 rounded-full bg-[#e6e3db]" /><span className="w-2.5 h-2.5 rounded-full bg-[#e6e3db]" />
              <span className="ml-2 text-[12px] text-[#9a968c] font-mono">Delhi · Dentists</span>
            </div>
            <div className="p-4 space-y-2.5">
              {[
                { n: 'Smile Studio Dental', s: 92, t: 'No HTTPS · no mobile' },
                { n: 'CityCare Clinic', s: 74, t: 'Weak SEO · no schema' },
                { n: 'Bright Orthodontics', s: 58, t: 'Outdated site' },
              ].map((r) => (
                <div key={r.n} className="flex items-center gap-3 p-3 rounded-xl border border-[#f0ede6] hover:border-[#e0ddd4] transition">
                  <div className="w-9 h-9 rounded-lg bg-[#f1efe9] flex items-center justify-center text-[#4F46E5] font-bold text-sm shrink-0">{r.n[0]}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold truncate">{r.n}</div>
                    <div className="text-[11px] text-[#9a968c] truncate">{r.t}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[15px] font-extrabold text-[#4F46E5]">{r.s}</div>
                    <div className="text-[9px] uppercase tracking-wider text-[#b6b2a8]">opportunity</div>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-center gap-2 mt-1 py-2 rounded-xl bg-[#141414] text-white text-[12px] font-semibold">
                <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                Generate outreach
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted by */}
      <section className="border-y border-[#ece9e1] bg-white/60">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-8">
          <p className="text-center text-[12px] uppercase tracking-[0.2em] text-[#9a968c] mb-6">Built for the agencies winning local clients</p>
          <BrandMarquee items={TRUSTED_BY} />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl mb-14">
          <p className="text-[13px] uppercase tracking-[0.2em] text-[#4F46E5] font-semibold mb-3">How it works</p>
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">From a cold city to a warm client, in three steps.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-10">
          {STEPS.map((s, i) => (
            <div key={s.n} className="border-t border-[#141414] pt-5 reveal" style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="text-[14px] font-mono text-[#9a968c] mb-3">{s.n}</div>
              <h3 className="text-[20px] font-bold mb-2.5">{s.title}</h3>
              <p className="text-[15px] text-[#5a5a5a] leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white border-y border-[#ece9e1]">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
          <div className="max-w-2xl mb-14 reveal">
            <p className="text-[13px] uppercase tracking-[0.2em] text-[#4F46E5] font-semibold mb-3">Why ScoutSaaS</p>
            <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">Everything between finding a lead and closing it.</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-10">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="flex gap-4 reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                <div className="w-11 h-11 rounded-xl bg-[#f4f2ec] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[#4F46E5]">{f.icon}</span>
                </div>
                <div>
                  <h3 className="text-[18px] font-bold mb-1.5">{f.title}</h3>
                  <p className="text-[15px] text-[#5a5a5a] leading-relaxed">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* A closer look — pinned horizontal scroll with an electric charge/discharge wire */}
      <WorkflowScroll items={CAPABILITIES} />

      {/* Pricing teaser (beta discount framing) */}
      <section id="pricing" className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28">
        <div className="max-w-2xl mb-12 reveal">
          <p className="text-[13px] uppercase tracking-[0.2em] text-[#4F46E5] font-semibold mb-3">Pricing</p>
          <h2 className="text-[32px] sm:text-[42px] font-extrabold tracking-[-0.02em] leading-tight">Simple credits. Beta prices locked in.</h2>
          <p className="text-[16px] text-[#5a5a5a] mt-4">Start free. Top up when you're ready — beta pricing is roughly half of what it'll be at launch, and it's locked while you're early.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {[
            { name: 'Free', was: null, now: '₹0', credits: '20 credits', note: 'To try it', cta: 'Start free', highlight: false },
            { name: 'Starter', was: '₹1,999', now: '₹999', credits: '200 credits', note: 'For freelancers', cta: 'Get Starter', highlight: true },
            { name: 'Growth', was: '₹4,999', now: '₹2,499', credits: '600 credits', note: 'For small agencies', cta: 'Get Growth', highlight: false },
          ].map((p, i) => (
            <div key={p.name} style={{ transitionDelay: `${i * 90}ms` }} className={`reveal rounded-2xl p-7 border ${p.highlight ? 'border-[#141414] bg-white shadow-[0_24px_60px_-30px_rgba(20,20,20,0.35)]' : 'border-[#e7e4dc] bg-white/70'}`}>
              {p.highlight && <div className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#4F46E5] bg-[#4F46E5]/10 rounded-full px-2.5 py-1 mb-3">Most popular · 50% off</div>}
              <div className="text-[15px] font-bold">{p.name}</div>
              <div className="text-[13px] text-[#9a968c] mb-4">{p.note}</div>
              <div className="flex items-end gap-2 mb-1">
                {p.was && <span className="text-[18px] text-[#b6b2a8] line-through">{p.was}</span>}
                <span className="text-[34px] font-extrabold leading-none">{p.now}</span>
              </div>
              <div className="text-[14px] text-[#5a5a5a] mb-6">{p.credits}</div>
              <a href="#get-started" className={`block text-center py-2.5 rounded-full text-[13px] font-semibold transition ${p.highlight ? 'bg-[#4F46E5] text-white hover:bg-[#4338CA]' : 'border border-[#dcd8ce] hover:bg-white'}`}>{p.cta}</a>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-[#9a968c] mt-5">A search costs 2 credits (refunded if it finds nothing new). Audits, outreach, and proposals are 1 credit each.</p>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-white border-y border-[#ece9e1]">
        <div className="max-w-[760px] mx-auto px-5 sm:px-8 py-20 sm:py-24">
          <h2 className="text-[28px] sm:text-[36px] font-extrabold tracking-[-0.02em] mb-10">Questions, answered.</h2>
          <div className="divide-y divide-[#ece9e1]">
            {FAQS.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex items-center justify-between cursor-pointer list-none text-[17px] font-semibold">
                  {f.q}
                  <span className="material-symbols-outlined text-[#9a968c] group-open:rotate-45 transition">add</span>
                </summary>
                <p className="text-[15px] text-[#5a5a5a] leading-relaxed mt-3">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Get started (auth) */}
      <section id="get-started" className="max-w-[1180px] mx-auto px-5 sm:px-8 py-20 sm:py-28 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div>
          <h2 className="text-[34px] sm:text-[46px] font-extrabold tracking-[-0.02em] leading-[1.05]">Your next client is one search away.</h2>
          <p className="text-[17px] text-[#5a5a5a] mt-5 max-w-md leading-relaxed">Create your free workspace, run your first extraction in under a minute, and see who in your city needs what you sell.</p>
          <div className="mt-7 flex items-center gap-6 text-[13px] text-[#6b6b6b]">
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-[#067647]">verified</span>20 free credits</span>
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px] text-[#4F46E5]">lock</span>No card required</span>
          </div>
        </div>
        <div className="w-full max-w-md justify-self-center lg:justify-self-end">
          <AuthForm />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#ece9e1]">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#9a968c]">
          <span>© {' '}ScoutSaaS — B2B Lead Engine</span>
          <div className="flex items-center gap-6">
            <Link to="/guide" className="hover:text-[#141414] transition">Guide</Link>
            <Link to="/terms" className="hover:text-[#141414] transition">Terms</Link>
            <Link to="/privacy" className="hover:text-[#141414] transition">Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
