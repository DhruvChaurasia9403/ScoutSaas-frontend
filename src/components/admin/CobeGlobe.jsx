import { useEffect, useMemo, useRef } from 'react';
import createGlobe from 'cobe';
import { useTheme } from '../../context/ThemeContext';

/**
 * Lightweight WebGL globe (cobe, ~3 KB). Plots businesses + users as markers (sized by
 * count), auto-rotates, and supports drag-to-spin. Theme-aware. Markers share one accent
 * color (cobe limitation), so the parent's layer pills drive which sets are passed in.
 */
export default function CobeGlobe({ businesses = [], users = [] }) {
  const canvasRef = useRef(null);
  const pointerInteracting = useRef(null);
  const pointerMovement = useRef(0);
  const { theme } = useTheme();
  const dark = theme === 'dark';

  const { markers, centerLng } = useMemo(() => {
    const pts = [...businesses, ...users].filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    const max = Math.max(1, ...pts.map((p) => p.count || 1));
    const ms = pts.map((p) => ({ location: [p.lat, p.lng], size: 0.05 + ((p.count || 1) / max) * 0.1 }));
    const avgLng = pts.length ? pts.reduce((s, p) => s + p.lng, 0) / pts.length : 20;
    return { markers: ms, centerLng: avgLng };
  }, [businesses, users]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let width = 0;
    // Start facing the data (its average longitude) so markers are visible on load.
    let phi = -centerLng * (Math.PI / 180);
    const onResize = () => { width = canvas.offsetWidth; };
    window.addEventListener('resize', onResize);
    onResize();

    const globe = createGlobe(canvas, {
      devicePixelRatio: 2,
      width: width * 2,
      height: width * 2,
      phi,
      theta: 0.3,
      dark: dark ? 1 : 0,
      diffuse: dark ? 1.6 : 0.7,
      mapSamples: 22000,
      mapBrightness: dark ? 7.5 : 1.5,
      baseColor: dark ? [0.30, 0.32, 0.46] : [0.82, 0.84, 0.92],
      markerColor: dark ? [0.62, 0.64, 1] : [0.39, 0.40, 0.95],
      glowColor: dark ? [0.18, 0.20, 0.4] : [0.88, 0.90, 1],
      markers,
      onRender: (state) => {
        if (pointerInteracting.current === null) phi += 0.004; // gentle auto-rotate
        state.phi = phi + pointerMovement.current;
        state.width = width * 2;
        state.height = width * 2;
      },
    });

    requestAnimationFrame(() => { canvas.style.opacity = '1'; });
    return () => { globe.destroy(); window.removeEventListener('resize', onResize); };
  }, [dark, markers, centerLng]);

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
        style={{ width: '100%', maxWidth: 520, aspectRatio: '1', cursor: 'grab', opacity: 0, transition: 'opacity 0.8s ease', contain: 'layout paint size' }}
      />
    </div>
  );
}
