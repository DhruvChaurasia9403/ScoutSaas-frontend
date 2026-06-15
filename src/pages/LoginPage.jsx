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
// Five stages of the engine, shown as a pinned, panning node-graph (a dark interlude).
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

function StageCard({ c, dim }) {
  return (
    <article className={`shrink-0 w-[320px] rounded-2xl border border-[#e7e4dc] bg-white p-6 shadow-[0_24px_60px_-34px_rgba(20,20,20,0.3)] transition-all duration-500 ${dim ? 'opacity-35' : 'opacity-100'}`}>
      <span className="inline-block text-[11px] font-bold uppercase tracking-[0.15em] text-[#4F46E5] mb-3">{c.tag}</span>
      <h3 className="text-[19px] font-bold text-[#141414] leading-snug mb-2.5">{c.title}</h3>
      <p className="text-[14px] text-[#5a5a5a] leading-relaxed mb-5">{c.body}</p>
      <ul className="space-y-2">
        {c.points.map((p) => (
          <li key={p} className="flex items-center gap-2 text-[13px] text-[#3a3a3a]">
            <span className="material-symbols-outlined text-[16px] text-[#4F46E5]">check_circle</span>{p}
          </li>
        ))}
      </ul>
    </article>
  );
}

// Pinned, LIGHT "node-graph" section (functionality borrowed from the reference, not its UI).
// On desktop, scrolling DOWN pans the stage clusters sideways while the active stage brightens
// (others dim), a static wireframe globe sits faint in the centre, and curved current-wires
// converge on it — building to a soft discharge at the final stage. The sticky inner holds the
// section on screen for the whole pan. Touch/mobile falls back to a stacked list.
function WorkflowScroll() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [desktop, setDesktop] = useState(false);
  const [dims, setDims] = useState({ maxX: 0, height: 0 });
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

  // Measure horizontal overflow → section height = how long the pin lasts.
  useEffect(() => {
    if (!desktop) return undefined;
    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const maxX = Math.max(0, track.scrollWidth - window.innerWidth + 80);
      setDims({ maxX, height: maxX + window.innerHeight });
    };
    measure();
    const t = setTimeout(measure, 400); // re-measure once fonts settle
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, [desktop]);

  // Scroll → pan + active-stage + discharge.
  useEffect(() => {
    if (!desktop || dims.maxX <= 0) return undefined;
    let raf = 0, chargedLocal = false, lastStage = -1;
    const loop = () => {
      const section = sectionRef.current, track = trackRef.current;
      if (section && track) {
        const total = dims.height - window.innerHeight;
        const p = total > 0 ? Math.min(1, Math.max(0, -section.getBoundingClientRect().top / total)) : 0;
        track.style.transform = `translate3d(${-p * dims.maxX}px,0,0)`;
        const s = Math.min(N - 1, Math.floor(p * N + 0.0001));
        if (s !== lastStage) { lastStage = s; setStage(s); }
        if (p > 0.96 && !chargedLocal) { chargedLocal = true; setCharged(true); setFlashKey((k) => k + 1); }
        else if (p < 0.9 && chargedLocal) { chargedLocal = false; setCharged(false); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [desktop, dims]);

  // Mobile / no-hover: stacked light stages (scroll-jacking feels broken on touch).
  if (!desktop) {
    return (
      <section className="bg-[#FAFAF7] py-20">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8">
          <p className="text-[13px] uppercase tracking-[0.2em] text-[#4F46E5] font-semibold mb-3 reveal">A closer look</p>
          <h2 className="text-[30px] font-extrabold tracking-[-0.02em] leading-tight mb-10 reveal">The whole workflow.</h2>
          <div className="space-y-12">
            {STAGES.map((st, i) => (
              <div key={st.label} className="reveal">
                <div className="flex items-baseline gap-3 mb-3">
                  <span className="font-mono text-[12px] text-[#9a968c]">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="text-[20px] font-bold text-[#141414]">{st.label}</h3>
                </div>
                <p className="text-[14px] text-[#5a5a5a] mb-5 max-w-md">{st.desc}</p>
                <div className="grid gap-4">{st.cards.map((c) => <StageCard key={c.title} c={c} dim={false} />)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Desktop: pinned panning node-graph (light).
  return (
    <section ref={sectionRef} style={{ height: dims.height ? `${dims.height}px` : '300vh' }} className="relative bg-[#FAFAF7]">
      <div className="sticky top-0 h-screen overflow-hidden">
        {/* Static centrepiece — a faint wireframe globe + soft glow (on-theme; never obscures cards) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
          <div className="absolute w-[640px] h-[640px] max-w-[82vw] rounded-full" style={{ background: 'radial-gradient(circle, rgba(79,70,229,0.09), transparent 68%)' }} />
          <svg viewBox="0 0 200 200" className="w-[460px] max-w-[54vw] opacity-50">
            <g fill="none" stroke="#bdb8d8" strokeWidth="0.5">
              <circle cx="100" cy="100" r="94" />
              <ellipse cx="100" cy="100" rx="64" ry="94" />
              <ellipse cx="100" cy="100" rx="32" ry="94" />
              <ellipse cx="100" cy="100" rx="94" ry="64" />
              <ellipse cx="100" cy="100" rx="94" ry="32" />
              <line x1="100" y1="6" x2="100" y2="194" />
              <line x1="6" y1="100" x2="194" y2="100" />
            </g>
          </svg>
        </div>

        {/* Curved current-wires converging on the centre */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none z-[1]">
          {['M50 50 C 34 50 28 26 4 24', 'M50 50 C 34 56 26 80 4 82', 'M50 50 C 66 50 72 26 96 24', 'M50 50 C 66 56 74 80 96 82'].map((d, i) => (
            <path key={i} d={d} fill="none" stroke={charged ? '#4F46E5' : '#d3cef0'} strokeWidth="0.4"
              vectorEffect="non-scaling-stroke" className="wire-flow" strokeDasharray="5 9"
              style={{ filter: charged ? 'drop-shadow(0 0 4px rgba(79,70,229,.55))' : 'none', animationDelay: `${i * 0.12}s` }} />
          ))}
        </svg>

        {/* Stage header — updates live as you scroll through the stages */}
        <div className="absolute top-7 left-1/2 -translate-x-1/2 z-20 w-[min(900px,92vw)] rounded-2xl border border-[#e7e4dc] bg-white/85 backdrop-blur-md px-6 py-4 shadow-[0_20px_50px_-30px_rgba(20,20,20,0.2)]">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 text-[12px]">
              <span className="font-mono uppercase tracking-[0.2em] text-[#9a968c]">Stage {String(stage + 1).padStart(2, '0')} / {N}</span>
              <span className="inline-flex items-center gap-1 text-[#067647] font-mono uppercase tracking-wider"><span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />Live</span>
              <span className="text-[#141414] font-bold text-[15px] ml-1">{STAGES[stage].label}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {STAGES.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === stage ? 'w-7 bg-[#141414]' : 'w-3.5 bg-[#141414]/15'}`} />)}
            </div>
          </div>
          <p className="text-[13px] text-[#5a5a5a] mt-2 leading-relaxed">{STAGES[stage].desc}</p>
        </div>

        {/* Panning track of stage clusters */}
        <div ref={trackRef} className="absolute inset-0 flex items-center gap-[14vw] px-[14vw] z-[5] will-change-transform">
          {STAGES.map((st, i) => (
            <div key={st.label} className="shrink-0 flex flex-col gap-4">
              {st.cards.map((c) => <StageCard key={c.title} c={c} dim={i !== stage} />)}
            </div>
          ))}
          <div className="shrink-0 w-[20vw]" />
        </div>

        {/* Discharge — a soft light bloom behind the cards + a 'fully charged' pill */}
        {charged && (
          <>
            <div key={flashKey} className="discharge-flash absolute left-1/2 top-1/2 w-[70vw] h-[70vw] rounded-full pointer-events-none z-[2]"
              style={{ background: 'radial-gradient(circle, rgba(79,70,229,.20), transparent 60%)' }} />
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-[16] inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#4F46E5] bg-white/85 border border-[#e7e4dc] rounded-full px-3 py-1 shadow-sm">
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
  const base = 'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-[14px] font-semibold transition-[background,transform] duration-200 ease-out will-change-transform';
  const styles = variant === 'solid'
    ? 'bg-[#141414] text-white hover:bg-[#000]'
    : 'border border-[#dcd8ce] text-[#141414] hover:bg-white';
  return <a ref={ref} href={to} onClick={onClick} onPointerMove={move} onPointerLeave={reset} className={`${base} ${styles}`}>{children}</a>;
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
    <div className="min-h-screen w-full bg-[#FAFAF7] text-[#141414] antialiased overflow-x-clip" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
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

      {/* A closer look — pinned dark node-graph: scroll to pan stages, 3D core, discharge */}
      <WorkflowScroll />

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
