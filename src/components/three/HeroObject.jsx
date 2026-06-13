import { Canvas } from '@react-three/fiber';
import { Float, Icosahedron, MeshDistortMaterial, OrbitControls, Sparkles } from '@react-three/drei';

/**
 * A living, slowly-rotating distorted gem in the Veloraa palette. Interactive
 * (drag to spin) and self-animating. Lazy-loaded so three.js stays out of the
 * main bundle.
 */
export default function HeroObject() {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.6], fov: 45 }}
      dpr={[1, 1.8]}
      gl={{ antialias: true, alpha: true }}
      style={{ width: '100%', height: '100%' }}
    >
      <ambientLight intensity={0.45} />
      <pointLight position={[4, 4, 5]} intensity={3.2} color="#c0c1ff" />
      <pointLight position={[-5, -3, -2]} intensity={2.2} color="#494bd6" />
      <pointLight position={[0, 3, -4]} intensity={1.4} color="#8083ff" />

      <Float speed={1.5} rotationIntensity={0.7} floatIntensity={1.3}>
        <Icosahedron args={[1.45, 4]}>
          <MeshDistortMaterial
            color="#5457e6"
            distort={0.42}
            speed={1.7}
            roughness={0.12}
            metalness={0.95}
          />
        </Icosahedron>
      </Float>

      <Sparkles count={70} scale={7} size={2.5} speed={0.35} color="#c0c1ff" opacity={0.7} />

      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.1} />
    </Canvas>
  );
}
