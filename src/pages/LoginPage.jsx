import { Suspense, lazy, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../context/SessionContext';
import { GlowCard, ErrorBoundary } from '../components/ui/index';

// three.js is heavy — load it as its own chunk, after the page paints.
const HeroObject = lazy(() => import('../components/three/HeroObject'));

const FEATURES = [
  { icon: 'travel_explore', title: 'Discover', body: 'Pick a city and your niches. We surface contactable, fairly-distributed local businesses — no scraping, no duplicates flooding the same inboxes.' },
  { icon: 'auto_awesome', title: 'Audit', body: 'An AI digital-health audit scores each lead’s web presence and surfaces the concrete gaps you can fix and sell against.' },
  { icon: 'send', title: 'Outreach', body: 'Generate grounded, no-fluff outreach, send from your Gmail, and let timed follow-ups run until they reply.' },
];

const STEPS = [
  { n: '01', title: 'Sign in with Google', body: 'One click. A personal workspace and starter credits are provisioned instantly.' },
  { n: '02', title: 'Run the engine', body: 'Choose a city + niches. Each run returns up to 20 qualified, contactable leads.' },
  { n: '03', title: 'Audit & reach out', body: 'Score a lead, draft outreach grounded in its real gaps, and send — all in one place.' },
];

function GoogleButton({ onClick, className = '' }) {
  return (
    <button
      onClick={onClick}
      type="button"
      className={`btn-primary inline-flex items-center justify-center gap-3 px-7 py-4 rounded-full text-[13px] font-semibold uppercase tracking-widest ${className}`}
    >
      <span className="material-symbols-outlined text-[20px]">login</span>
      Continue with Google
    </button>
  );
}

const FIELD =
  'w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-[14px] text-on-surface ' +
  'placeholder:text-outline outline-none focus:border-[rgba(166,168,255,0.55)] focus:ring-0 transition-colors';

// Email + password sign-in / create-account, with Google as an alternative.
function AuthForm() {
  const { login, loginWithEmail, registerWithEmail } = useSession();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const isSignup = mode === 'signup';

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (isSignup && !agreed) {
      setError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        await registerWithEmail(email.trim(), name.trim(), password);
        setNotice('Almost there — check your inbox for a link to verify your email and activate your account.');
        setPassword('');
      } else {
        // On success the session becomes authenticated and the app routes away from here.
        await loginWithEmail(email.trim(), password);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function switchMode(next) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  return (
    <form onSubmit={submit} className="glass rounded-2xl p-6 max-w-md">
      <div className="flex gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10 mb-5 text-[12px] font-semibold">
        <button
          type="button"
          onClick={() => switchMode('signin')}
          className={`flex-1 py-2 rounded-full transition-colors ${!isSignup ? 'bg-primary-container text-white' : 'text-on-surface-variant'}`}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => switchMode('signup')}
          className={`flex-1 py-2 rounded-full transition-colors ${isSignup ? 'bg-primary-container text-white' : 'text-on-surface-variant'}`}
        >
          Create account
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {isSignup && (
          <input
            className={FIELD}
            type="text"
            placeholder="Your name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}
        <input
          className={FIELD}
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          className={FIELD}
          type="password"
          placeholder={isSignup ? 'Create a password (min 8 chars)' : 'Password'}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
      </div>

      {isSignup && (
        <label className="flex items-start gap-2 mt-3 text-[12px] text-on-surface-variant cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 accent-[#6366F1]"
          />
          <span>
            I agree to the{' '}
            <Link to="/terms" target="_blank" className="text-primary hover:underline">Terms</Link>{' '}
            and{' '}
            <Link to="/privacy" target="_blank" className="text-primary hover:underline">Privacy Policy</Link>.
          </span>
        </label>
      )}

      {!isSignup && (
        <div className="mt-2 text-right">
          <Link to="/forgot-password" className="text-[12px] text-on-surface-variant hover:text-primary transition-colors">
            Forgot password?
          </Link>
        </div>
      )}

      {error && (
        <div className="mt-4 text-[13px] text-error bg-[rgba(255,138,138,0.1)] border border-[rgba(255,138,138,0.25)] rounded-xl px-3 py-2">
          {error}
        </div>
      )}
      {notice && (
        <div className="mt-4 text-[13px] text-success bg-[rgba(52,211,153,0.1)] border border-[rgba(52,211,153,0.25)] rounded-xl px-3 py-2">
          {notice}
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        className="btn-primary w-full mt-4 py-3.5 rounded-full text-[13px] font-semibold uppercase tracking-widest disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
      >
        {busy && <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>}
        {isSignup ? 'Create account' : 'Sign in'}
      </button>

      <div className="flex items-center gap-3 my-4 text-[11px] text-outline uppercase tracking-widest">
        <span className="flex-1 h-px bg-white/10" />or<span className="flex-1 h-px bg-white/10" />
      </div>
      <GoogleButton onClick={login} className="w-full !py-3.5" />
      <p className="mt-3 text-[11px] text-outline text-center leading-relaxed">
        By continuing you agree to our{' '}
        <Link to="/terms" className="text-on-surface-variant hover:text-primary">Terms</Link> &{' '}
        <Link to="/privacy" className="text-on-surface-variant hover:text-primary">Privacy Policy</Link>.
      </p>
    </form>
  );
}

export default function LoginPage() {
  const { login } = useSession();

  return (
    <div className="min-h-screen w-full text-on-surface relative aurora-bg overflow-x-hidden">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="fixed top-[-15%] left-[20%] w-[700px] h-[700px] bg-primary-container rounded-full blur-[160px] opacity-[0.12] pointer-events-none animate-glow-drift" />
      <div className="fixed bottom-[-20%] right-[14%] w-[600px] h-[600px] bg-tertiary rounded-full blur-[160px] opacity-[0.08] pointer-events-none animate-glow-drift-slow" />

      {/* Top bar */}
      <header className="relative z-20 max-w-[1200px] mx-auto px-5 sm:px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-container to-[#7C3AED] flex items-center justify-center shadow-glow">
            <span className="material-symbols-outlined icon-filled text-[18px] text-white">bolt</span>
          </div>
          <span className="text-[17px] font-extrabold tracking-tight">ScoutSaaS</span>
        </div>
        <a href="#how" className="hidden sm:inline-flex text-[12px] text-on-surface-variant hover:text-on-surface transition-colors items-center gap-1">
          How it works
          <span className="material-symbols-outlined text-[16px]">arrow_downward</span>
        </a>
      </header>

      {/* Hero */}
      <section className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 grid lg:grid-cols-2 gap-8 items-center min-h-[78vh]">
        <div className="animate-fadeInUp">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full glass mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse-soft" />
            <span className="font-mono text-[11px] text-on-surface-variant uppercase tracking-[0.2em]">B2B Lead Engine</span>
          </div>
          <h1 className="text-[44px] md:text-[56px] font-extrabold leading-[1.05] tracking-tight">
            Find clients who <span className="text-gradient">need you.</span>
          </h1>
          <p className="text-lg text-on-surface-variant mt-5 max-w-lg leading-relaxed">
            Discover local businesses with weak web presence, audit them with AI, and reach out — all in one premium workspace.
          </p>
          <div className="mt-8">
            <AuthForm />
            <a href="#how" className="mt-4 text-sm text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1 transition-colors">
              See how it works
              <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
            </a>
          </div>
          <div className="mt-8 flex items-center gap-6 text-[12px] text-outline font-mono uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-success">verified</span>Starter credits free</span>
            <span className="inline-flex items-center gap-1.5"><span className="material-symbols-outlined text-[16px] text-primary">lock</span>No card required</span>
          </div>
        </div>

        {/* 3D centrepiece — spins with scroll momentum */}
        <div className="h-[340px] lg:h-[480px] relative">
          <ErrorBoundary
            fallback={
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-container to-tertiary blur-2xl opacity-40" />
              </div>
            }
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-container to-tertiary blur-2xl opacity-40 animate-pulse-soft" />
                </div>
              }
            >
              <HeroObject />
            </Suspense>
          </ErrorBoundary>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 text-[11px] text-outline font-mono uppercase tracking-wider opacity-70">
            <span className="material-symbols-outlined text-[14px]">swipe_vertical</span>
            Scroll to spin
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 py-20">
        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <GlowCard key={f.title} className="rounded-3xl p-7" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="relative z-[2]">
                <div className="w-12 h-12 rounded-2xl bg-[rgba(99,102,241,0.14)] border border-[rgba(166,168,255,0.2)] flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-primary">{f.icon}</span>
                </div>
                <h3 className="text-[20px] font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-on-surface-variant leading-relaxed">{f.body}</p>
              </div>
            </GlowCard>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 py-16">
        <h2 className="text-[32px] font-extrabold tracking-tight text-center mb-3">From cold city to warm client</h2>
        <p className="text-on-surface-variant text-center mb-12 max-w-xl mx-auto">Three steps. Minutes, not weeks.</p>
        <div className="grid md:grid-cols-3 gap-6">
          {STEPS.map((s) => (
            <div key={s.n} className="glass rounded-3xl p-7">
              <div className="text-gradient text-[40px] font-extrabold leading-none mb-4">{s.n}</div>
              <h3 className="text-[18px] font-bold mb-2">{s.title}</h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 py-20">
        <div className="glass-strong rounded-[2rem] px-6 sm:px-10 py-12 sm:py-16 text-center relative overflow-hidden">
          <div className="absolute top-[-40%] left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary-container rounded-full blur-[140px] opacity-20 pointer-events-none" />
          <div className="relative z-[2]">
            <h2 className="text-[26px] sm:text-[34px] font-extrabold tracking-tight mb-3">Your next client is one search away.</h2>
            <p className="text-on-surface-variant mb-8 max-w-md mx-auto">Sign in and run your first extraction in under a minute.</p>
            <GoogleButton onClick={login} className="mx-auto" />
          </div>
        </div>
      </section>

      <footer className="relative z-10 max-w-[1200px] mx-auto px-5 sm:px-8 py-10 border-t border-white/[0.06] flex items-center justify-between text-[12px] text-outline gap-4 flex-wrap">
        <span>© ScoutSaaS — B2B Lead Engine</span>
        <div className="flex items-center gap-5">
          <Link to="/guide" className="hover:text-on-surface transition-colors">Guide</Link>
          <Link to="/terms" className="hover:text-on-surface transition-colors">Terms</Link>
          <Link to="/privacy" className="hover:text-on-surface transition-colors">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}
