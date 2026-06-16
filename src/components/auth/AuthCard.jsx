import { Link } from 'react-router-dom';

// Shared input style for the standalone auth pages.
export const FIELD =
  'w-full bg-surface-container-high border border-outline-variant rounded-xl px-4 py-3 text-[14px] text-on-surface ' +
  'placeholder:text-outline outline-none focus:border-primary focus:ring-0 transition-colors';

/** Centered glass card on the brand background — used by the verify / reset / forgot pages. */
export default function AuthCard({ icon, title, subtitle, children }) {
  return (
    <div className="min-h-screen w-full text-on-surface relative aurora-bg overflow-hidden flex items-center justify-center px-6 py-12">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="fixed top-[-15%] left-[20%] w-[600px] h-[600px] bg-primary-container rounded-full blur-[160px] opacity-[0.05] pointer-events-none" />
      <div className="relative z-10 w-full max-w-md">
        <Link to="/" className="flex items-center gap-3 justify-center mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-container to-[#7C3AED] flex items-center justify-center shadow-glow">
            <span className="material-symbols-outlined icon-filled text-[18px] text-white">bolt</span>
          </div>
          <span className="text-[17px] font-extrabold tracking-tight">ScoutSaaS</span>
        </Link>
        <div className="glass-strong rounded-3xl p-8">
          <div className="flex flex-col items-center text-center mb-6">
            {icon && <span className="material-symbols-outlined text-primary text-[32px] mb-2">{icon}</span>}
            <h1 className="text-[22px] font-bold">{title}</h1>
            {subtitle && <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
