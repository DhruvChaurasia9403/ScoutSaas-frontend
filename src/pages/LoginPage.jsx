import { Suspense, lazy } from 'react';
import { useSession } from '../context/SessionContext';

// three.js is heavy — load it as its own chunk, after the page paints.
const HeroObject = lazy(() => import('../components/three/HeroObject'));

export default function LoginPage() {
  const { login } = useSession();

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-background text-on-surface grid-bg relative overflow-hidden">
      <div className="fixed top-[-15%] left-[30%] w-[700px] h-[700px] bg-primary rounded-full blur-[150px] opacity-[0.10] pointer-events-none animate-glow-drift" />
      <div className="fixed bottom-[-20%] right-[20%] w-[600px] h-[600px] bg-inverse-primary rounded-full blur-[150px] opacity-[0.08] pointer-events-none animate-glow-drift-slow" />

      <div className="flex flex-col items-center gap-6 z-10">
        {/* Living 3D centerpiece */}
        <div className="w-[340px] h-[280px] -mb-2">
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center">
                <div className="w-28 h-28 rounded-full bg-gradient-to-br from-primary to-inverse-primary blur-2xl opacity-40 animate-pulse" />
              </div>
            }
          >
            <HeroObject />
          </Suspense>
        </div>

        <div className="glass-panel-elevated rounded-2xl px-10 py-10 w-[420px] flex flex-col items-center gap-6 border border-[rgba(255,255,255,0.08)]">
          <div className="text-center">
            <span className="font-mono text-[11px] text-primary uppercase tracking-[0.3em]">ScoutSaaS</span>
            <h1 className="text-[26px] font-bold text-gradient mt-1">Find clients who need you.</h1>
            <p className="text-sm text-outline mt-2">
              Discover local businesses with weak web presence, audit them, and reach out — all in one place.
            </p>
          </div>

          <button
            onClick={login}
            className="w-full bg-inverse-primary hover:bg-primary-container text-white px-6 py-4 rounded-full text-[13px] font-semibold uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(73,75,214,0.4)] hover:shadow-[0_0_30px_rgba(128,131,255,0.6)] flex items-center justify-center gap-3"
          >
            <span className="material-symbols-outlined text-[20px]">login</span>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}
