import { Link } from 'react-router-dom';

/** Branded, scrollable article shell for the Terms / Privacy / Guide pages. */
export default function DocPage({ icon = 'bolt', title, updated, children }) {
  return (
    <div className="min-h-screen w-full text-on-surface relative aurora-bg overflow-y-auto">
      <div className="absolute inset-0 grid-bg pointer-events-none" />
      <div className="fixed top-[-15%] left-[20%] w-[600px] h-[600px] bg-primary-container rounded-full blur-[160px] opacity-[0.05] pointer-events-none" />
      <div className="relative z-10 max-w-3xl mx-auto px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface mb-8 transition-colors">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
        </Link>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-container to-[#7C3AED] flex items-center justify-center shadow-glow">
            <span className="material-symbols-outlined icon-filled text-[18px] text-white">{icon}</span>
          </div>
          <span className="text-[15px] font-extrabold tracking-tight">ScoutSaaS</span>
        </div>
        <h1 className="text-[32px] font-extrabold tracking-tight">{title}</h1>
        {updated && <p className="text-sm text-outline mt-1.5 mb-10">Last updated {updated}</p>}
        <div className="flex flex-col gap-7 pb-16">{children}</div>
      </div>
    </div>
  );
}

export function Section({ title, children }) {
  return (
    <section>
      {title && <h2 className="text-[18px] font-bold text-on-surface mb-2.5">{title}</h2>}
      <div className="flex flex-col gap-2.5 text-[14px] text-on-surface-variant leading-relaxed">{children}</div>
    </section>
  );
}

export function Bullet({ children }) {
  return (
    <li className="flex gap-2.5">
      <span className="material-symbols-outlined text-primary text-[16px] mt-0.5 shrink-0">chevron_right</span>
      <span>{children}</span>
    </li>
  );
}
