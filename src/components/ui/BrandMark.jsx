import { useState } from 'react';

/**
 * The ScoutSaaS brand mark (the orb). Renders /scoutsaas-logo.webp from public/;
 * until that file exists it falls back to the original bolt glyph, so nothing breaks.
 * Save the logo image to elite-b2b/public/scoutsaas-logo.webp to switch it on everywhere.
 */
export default function BrandMark({ size = 32, className = '' }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-primary-container to-[#7C3AED] shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <span className="material-symbols-outlined icon-filled text-white" style={{ fontSize: Math.round(size * 0.56) }}>bolt</span>
      </span>
    );
  }

  return (
    <img
      src="/scoutsaas-logo.webp"
      alt="ScoutSaaS"
      width={size}
      height={size}
      onError={() => setFailed(true)}
      className={`rounded-xl object-cover shrink-0 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
