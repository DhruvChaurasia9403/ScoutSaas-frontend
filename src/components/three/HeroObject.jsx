import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Icosahedron, MeshDistortMaterial, Sparkles } from '@react-three/drei';

/**
 * Scroll-driven 3D centrepiece.
 *
 * The gem's spin is governed by simple physics tied to the user's scroll:
 *   • each scroll tick injects angular velocity (impulse) proportional to the
 *     scroll delta and direction;
 *   • every frame that velocity decays toward a slow idle spin (friction /
 *     inertia), so when you stop scrolling it eases to a glide rather than
 *     snapping to a halt;
 *   • motion is frame-rate independent (scaled by delta) and respects
 *     prefers-reduced-motion.
 *
 * Memory safety: the only manual subscription is one passive scroll listener,
 * removed on unmount. The Three.js scene/geometry/material are owned by R3F and
 * disposed automatically when the <Canvas> unmounts — no leaked GPU resources.
 */

function useScrollVelocity() {
  const velocityRef = useRef(0); // current angular impulse, decays over time
  const lastScrollYRef = useRef(typeof window !== 'undefined' ? window.scrollY : 0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    lastScrollYRef.current = window.scrollY;
    function onScroll() {
      const delta = window.scrollY - lastScrollYRef.current;
      lastScrollYRef.current = window.scrollY;
      // Impulse from scroll movement, clamped so a fast flick can't over-spin.
      velocityRef.current += Math.max(-12, Math.min(12, delta * 0.06));
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return velocityRef;
}

function Gem({ velocityRef, reduced }) {
  const meshRef = useRef();

  useFrame((_, rawDelta) => {
    const node = meshRef.current;
    if (!node) return;
    const delta = Math.min(rawDelta, 0.05); // guard against tab-switch time jumps
    if (reduced) {
      node.rotation.y += 0.05 * delta; // barely-there drift
      return;
    }
    const idleSpin = 0.18; // baseline radians/sec when at rest
    node.rotation.y += (idleSpin + velocityRef.current) * delta;
    node.rotation.x += velocityRef.current * 0.25 * delta; // a little tumble while scrolling
    // Exponential friction -> inertia: glides to a stop, frame-rate independent.
    velocityRef.current *= Math.exp(-2.4 * delta);
    if (Math.abs(velocityRef.current) < 0.0008) velocityRef.current = 0;
  });

  return (
    <Float speed={1.1} rotationIntensity={0.15} floatIntensity={1.1}>
      <Icosahedron ref={meshRef} args={[1.45, 6]}>
        <MeshDistortMaterial color="#5457e6" distort={0.4} speed={1.6} roughness={0.1} metalness={0.92} />
      </Icosahedron>
    </Float>
  );
}

export default function HeroObject() {
  const velocityRef = useScrollVelocity();
  const reduced = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return (
    <Canvas
      camera={{ position: [0, 0, 4.8], fov: 45 }}
      dpr={[1, 1.8]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 4, 5]} intensity={3.2} color="#a6a8ff" />
      <pointLight position={[-5, -3, -2]} intensity={2.2} color="#4f46e5" />
      <pointLight position={[0, 3, -4]} intensity={1.6} color="#22d3ee" />
      <Gem velocityRef={velocityRef} reduced={reduced} />
      <Sparkles count={64} scale={7} size={2.4} speed={reduced ? 0 : 0.3} color="#c9caff" opacity={0.7} />
    </Canvas>
  );
}
