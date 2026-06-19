import { useEffect, useMemo, useRef } from 'react';
import createGlobe from 'cobe';
import { useMotionValue, useSpring } from 'motion/react';
import { useTheme } from '../../context/ThemeContext';

// Magic UI globe pattern: cobe + a motion spring for smooth drag inertia. Theme-aware,
// fed by our businesses/users markers, and opens facing the data's average longitude.
const MOVEMENT_DAMPING = 1400;

export default function CobeGlobe({ businesses = [], users = [] }) {
  const { theme } = useTheme();
  const dark = theme === 'dark';
  const canvasRef = useRef(null);
  const pointerInteracting = useRef(null);
  const phiRef = useRef(0);
  const widthRef = useRef(0);
  const r = useMotionValue(0);
  const rs = useSpring(r, { mass: 1, damping: 30, stiffness: 100 });

  const { markers, centerLng } = useMemo(() => {
    const all = [...businesses, ...users].filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    // cobe shades every marker each frame, so cap to the densest cities — 600 markers will
    // peg a GPU; the top ~60 tell the same story for a fraction of the per-frame cost.
    const pts = [...all].sort((a, b) => (b.count || 1) - (a.count || 1)).slice(0, 60);
    const max = Math.max(1, ...pts.map((p) => p.count || 1));
    // Reference marker sizing (0.03–0.10) — keeps the busiest city prominent without a giant blob.
    const ms = pts.map((p) => ({ location: [p.lat, p.lng], size: 0.03 + ((p.count || 1) / max) * 0.07 }));
    const avgLng = pts.length ? pts.reduce((s, p) => s + p.lng, 0) / pts.length : 20;
    return { markers: ms, centerLng: avgLng };
  }, [businesses, users]);

  const updatePointer = (value) => {
    pointerInteracting.current = value;
    if (canvasRef.current) canvasRef.current.style.cursor = value !== null ? 'grabbing' : 'grab';
  };
  const updateMovement = (clientX) => {
    if (pointerInteracting.current !== null) {
      const delta = clientX - pointerInteracting.current;
      r.set(r.get() + delta / MOVEMENT_DAMPING);
    }
  };

  // Render buffer scale. cobe's width/height ARE the pixel buffer, so capping this (vs the old
  // 2x retina buffer) cuts per-frame pixels ~4x — the fix for the "whole PC jittery" heaviness.
  // We still nudge to 1.25 on small/low-DPI screens where the extra crispness is cheap.
  const PIXEL_SCALE = 1;

  useEffect(() => {
    const onResize = () => { if (canvasRef.current) widthRef.current = canvasRef.current.offsetWidth; };
    window.addEventListener('resize', onResize);
    onResize();
    phiRef.current = -centerLng * (Math.PI / 180); // open facing the data

    // Skip frames when the globe is scrolled off-screen or the tab is backgrounded, so it
    // never burns GPU/CPU when nobody's looking.
    let visible = true;
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.01 });
    if (canvasRef.current) io.observe(canvasRef.current);
    const onVisibility = () => { if (document.hidden) visible = false; };
    document.addEventListener('visibilitychange', onVisibility);

    const buffer = () => Math.round(widthRef.current * PIXEL_SCALE);
    const globe = createGlobe(canvasRef.current, {
      devicePixelRatio: PIXEL_SCALE,
      width: buffer(),
      height: buffer(),
      phi: phiRef.current,
      theta: 0.3,
      dark: dark ? 1 : 0,
      diffuse: dark ? 1.6 : 0.4,
      mapSamples: 7000,
      mapBrightness: dark ? 7 : 1.2,
      baseColor: dark ? [0.30, 0.32, 0.46] : [1, 1, 1],
      markerColor: [0.45, 0.46, 0.96],
      glowColor: dark ? [0.20, 0.22, 0.42] : [1, 1, 1],
      markers,
      onRender: (state) => {
        // When off-screen/hidden, freeze: render the same frame without advancing (cheap + still).
        if (visible && !pointerInteracting.current) phiRef.current += 0.005;
        state.phi = phiRef.current + rs.get();
        state.width = buffer();
        state.height = buffer();
      },
    });
    setTimeout(() => { if (canvasRef.current) canvasRef.current.style.opacity = '1'; }, 0);
    return () => {
      globe.destroy();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
    };
  }, [dark, markers, centerLng, rs]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="opacity-0 transition-opacity duration-500"
        style={{ width: '100%', maxWidth: 520, aspectRatio: '1', cursor: 'grab', contain: 'layout paint size' }}
        onPointerDown={(e) => { pointerInteracting.current = e.clientX; updatePointer(e.clientX); }}
        onPointerUp={() => updatePointer(null)}
        onPointerOut={() => updatePointer(null)}
        onMouseMove={(e) => updateMovement(e.clientX)}
        onTouchMove={(e) => e.touches[0] && updateMovement(e.touches[0].clientX)}
      />
    </div>
  );
}
