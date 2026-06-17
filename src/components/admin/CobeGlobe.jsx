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
    const pts = [...businesses, ...users].filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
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

  useEffect(() => {
    const onResize = () => { if (canvasRef.current) widthRef.current = canvasRef.current.offsetWidth; };
    window.addEventListener('resize', onResize);
    onResize();
    phiRef.current = -centerLng * (Math.PI / 180); // open facing the data
    const globe = createGlobe(canvasRef.current, {
      devicePixelRatio: 2,
      width: widthRef.current * 2,
      height: widthRef.current * 2,
      phi: phiRef.current,
      theta: 0.3,
      dark: dark ? 1 : 0,
      diffuse: dark ? 1.6 : 0.4,
      mapSamples: 16000,
      mapBrightness: dark ? 7 : 1.2,
      baseColor: dark ? [0.30, 0.32, 0.46] : [1, 1, 1],
      markerColor: [0.45, 0.46, 0.96],
      glowColor: dark ? [0.20, 0.22, 0.42] : [1, 1, 1],
      markers,
      onRender: (state) => {
        if (!pointerInteracting.current) phiRef.current += 0.005;
        state.phi = phiRef.current + rs.get();
        state.width = widthRef.current * 2;
        state.height = widthRef.current * 2;
      },
    });
    setTimeout(() => { if (canvasRef.current) canvasRef.current.style.opacity = '1'; }, 0);
    return () => { globe.destroy(); window.removeEventListener('resize', onResize); };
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
