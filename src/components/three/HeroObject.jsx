import { useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Icosahedron, MeshDistortMaterial, Sparkles } from '@react-three/drei';

/**
 * Scroll-driven 3D centrepiece — a glowing crystal whose spin is governed by scroll
 * momentum (impulse on scroll, exponential friction to a slow idle glide). Emissive +
 * coloured rim lights so it reads as a lit gem (not a black blob) on the dark page.
 *
 * Memory safety: one passive scroll listener, removed on unmount; the Three scene is
 * owned by R3F and disposed when <Canvas> unmounts.
 */

function useScrollVelocity() {
  const velocityRef = useRef(0);
  const lastScrollYRef = useRef(typeof window !== 'undefined' ? window.scrollY : 0);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    lastScrollYRef.current = window.scrollY;
    function onScroll() {
      const delta = window.scrollY - lastScrollYRef.current;
      lastScrollYRef.current = window.scrollY;
      velocityRef.current += Math.max(-12, Math.min(12, delta * 0.06));
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return velocityRef;
}

function Gem({ velocityRef, reduced }) {
  const meshRef = useRef();
  const wireRef = useRef();

  useFrame((_, rawDelta) => {
    const node = meshRef.current;
    if (!node) return;
    const delta = Math.min(rawDelta, 0.05);
    if (reduced) {
      node.rotation.y += 0.05 * delta;
      if (wireRef.current) wireRef.current.rotation.y = node.rotation.y;
      return;
    }
    const idleSpin = 0.18;
    node.rotation.y += (idleSpin + velocityRef.current) * delta;
    node.rotation.x += velocityRef.current * 0.25 * delta;
    if (wireRef.current) {
      wireRef.current.rotation.y = node.rotation.y;
      wireRef.current.rotation.x = node.rotation.x;
    }
    velocityRef.current *= Math.exp(-2.4 * delta);
    if (Math.abs(velocityRef.current) < 0.0008) velocityRef.current = 0;
  });

  return (
    <Float speed={1.0} rotationIntensity={0.12} floatIntensity={0.9}>
      <Icosahedron ref={meshRef} args={[1.5, 5]}>
        <MeshDistortMaterial
          color="#6d78ff"
          emissive="#3b2fae"
          emissiveIntensity={0.5}
          distort={0.3}
          speed={1.5}
          roughness={0.14}
          metalness={0.5}
        />
      </Icosahedron>
      {/* faint wireframe shell for crystalline structure */}
      <Icosahedron ref={wireRef} args={[1.64, 1]}>
        <meshBasicMaterial color="#a6a8ff" wireframe transparent opacity={0.14} />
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
      camera={{ position: [0, 0, 4.7], fov: 45 }}
      dpr={[1, 1.8]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={3.6} color="#a6a8ff" />
      <pointLight position={[-6, -3, -2]} intensity={2.6} color="#22d3ee" />
      <pointLight position={[0, 4, -5]} intensity={2.0} color="#7c3aed" />
      <Gem velocityRef={velocityRef} reduced={reduced} />
      <Sparkles count={70} scale={8} size={2.2} speed={reduced ? 0 : 0.3} color="#c9caff" opacity={0.6} />
    </Canvas>
  );
}
