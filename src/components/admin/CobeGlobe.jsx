import { useEffect, useMemo, useRef } from 'react';
import createGlobe from 'cobe';
import { useTheme } from '../../context/ThemeContext';

/**
 * Lightweight WebGL globe (cobe, ~3 KB) replacing the heavy Three.js ActivityGlobe.
 * Plots businesses + users as markers (sized by count), auto-rotates, and supports
 * drag-to-spin. Theme-aware. Markers share one accent color (cobe limitation), so the
 * layer pills/legend in the parent still drive which sets are passed in.
 */
export default function CobeGlobe({ businesses = [], users = [] }) {
  const canvasRef = useRef(null);
  const pointerInteracting = useRef(null);
  const pointerMovement = useRef(0);
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const markers = useMemo(() => {
    const max = Math.max(1, ...[...businesses, ...users].map((p) => p.count || 1));
    return [...businesses, ...users]
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng))
      .map((p) => ({ location: [p.lat, p.lng], size: 0.03 + ((p.count || 1) / max) * 0.07 }));
  }, [businesses, users]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let width = 0;
    let phi = 0;
    const onResize = () => { width = canvas.offsetWidth; };
    window.addEventListener('resize', onResize);
    onResize();

    const globe = createGlobe(canvas, {
      devicePixelRatio: 2,
      width: width * 2,
      height: width * 2,
      phi: 0,
      theta: 0.28,
      dark: dark ? 1 : 0,
      diffuse: dark ? 1.2 : 0.6,
      mapSamples: 16000,
      mapBrightness: dark ? 5 : 1.4,
      baseColor: dark ? [0.22, 0.22, 0.28] : [0.86, 0.86, 0.9],
      markerColor: [0.45, 0.46, 0.96], // indigo accent (matches --color-primary)
      glowColor: dark ? [0.08, 0.08, 0.13] : [0.92, 0.92, 0.96],
      markers,
      onRender: (state) => {
        if (pointerInteracting.current === null) phi += 0.0042; // gentle auto-rotate
        state.phi = phi + pointerMovement.current;
        state.width = width * 2;
        state.height = width * 2;
      },
    });

    requestAnimationFrame(() => { canvas.style.opacity = '1'; });
    return () => { globe.destroy(); window.removeEventListener('resize', onResize); };
  }, [dark, markers]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          pointerInteracting.current = e.clientX - pointerMovement.current;
          if (canvasRef.current) canvasRef.current.style.cursor = 'grabbing';
        }}
        onPointerUp={() => { pointerInteracting.current = null; if (canvasRef.current) canvasRef.current.style.cursor = 'grab'; }}
        onPointerOut={() => { pointerInteracting.current = null; if (canvasRef.current) canvasRef.current.style.cursor = 'grab'; }}
        onPointerMove={(e) => {
          if (pointerInteracting.current !== null) {
            pointerMovement.current = (e.clientX - pointerInteracting.current) / 200;
          }
        }}
        style={{ width: '100%', maxWidth: 480, aspectRatio: '1', cursor: 'grab', opacity: 0, transition: 'opacity 0.8s ease', contain: 'layout paint size' }}
      />
    </div>
  );
}
