import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

/**
 * Premium admin activity globe. A dark, wireframed sphere with a fresnel atmosphere
 * halo, a starfield, and glowing density points for two layers:
 *   • discovered businesses (indigo)
 *   • approximate user locations (cyan)
 * Auto-rotates, drag to spin, hover a point for a city + count. All Three.js
 * resources are owned by R3F and disposed when the <Canvas> unmounts.
 */

const GLOBE_R = 1.6;
const BUSINESS_COLOR = '#7c83ff';
const USER_COLOR = '#34d3ee';

function latLngToVec3(lat, lng, r) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return [
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  ];
}

const ATMOSPHERE_VERTEX = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const ATMOSPHERE_FRAGMENT = `
  varying vec3 vNormal;
  uniform vec3 glowColor;
  void main() {
    float intensity = pow(0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
    gl_FragColor = vec4(glowColor, 1.0) * intensity;
  }
`;

function Atmosphere() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { glowColor: { value: new THREE.Color('#5b6cff') } },
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  return (
    <mesh scale={1.22} material={material}>
      <sphereGeometry args={[GLOBE_R, 64, 64]} />
    </mesh>
  );
}

// The iconic NASA "blue marble" world map. Served from jsDelivr's GitHub mirror of the
// three-globe repo — the npm tarball omits the example images, which is why the previous
// /npm/ URL 404'd and left a black ball. The /gh/ path serves the file directly.
const EARTH_TEXTURE = 'https://cdn.jsdelivr.net/gh/vasturiano/three-globe/example/img/earth-blue-marble.jpg';

/** The Earth sphere with the real world map. Rendered unlit so the continents are always
 *  clearly visible; falls back to an ocean-blue sphere if the CDN ever fails. */
function Earth() {
  const [tex, setTex] = useState(null);
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      EARTH_TEXTURE,
      (texture) => {
        if (!active) return;
        texture.colorSpace = THREE.SRGBColorSpace;
        setTex(texture);
      },
      undefined,
      () => { /* CDN failed — keep the blue fallback sphere */ },
    );
    return () => { active = false; };
  }, []);
  return (
    <mesh>
      <sphereGeometry args={[GLOBE_R, 64, 64]} />
      <meshBasicMaterial map={tex} color={tex ? '#ffffff' : '#13315c'} />
    </mesh>
  );
}

function DataPoint({ position, color, size, label, count, onHover }) {
  const [hovered, setHovered] = useState(false);
  return (
    <group position={position}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHover({ position, label, count });
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
        }}
        scale={hovered ? 1.8 : 1}
      >
        <sphereGeometry args={[size, 14, 14]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {/* soft additive halo */}
      <mesh scale={2.6}>
        <sphereGeometry args={[size, 12, 12]} />
        <meshBasicMaterial color={color} transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Layer({ points, color, onHover }) {
  const maxCount = useMemo(
    () => points.reduce((m, p) => Math.max(m, p.count || 1), 1),
    [points],
  );
  return points.map((p, i) => {
    const norm = Math.log((p.count || 1) + 1) / Math.log(maxCount + 1);
    const size = 0.014 + 0.032 * norm;
    return (
      <DataPoint
        key={`${p.lat}_${p.lng}_${i}`}
        position={latLngToVec3(p.lat, p.lng, GLOBE_R * 1.012)}
        color={color}
        size={size}
        label={p.label}
        count={p.count}
        onHover={onHover}
      />
    );
  });
}

function Scene({ businesses, users }) {
  const [hover, setHover] = useState(null);
  return (
    <>
      <ambientLight intensity={0.55} />
      <pointLight position={[5, 3, 5]} intensity={2.2} color="#a6a8ff" />
      <pointLight position={[-5, -2, -4]} intensity={1.4} color="#22d3ee" />
      <Stars radius={60} depth={40} count={2500} factor={3} saturation={0} fade speed={0.6} />

      {/* textured Earth (real world map) */}
      <Earth />
      <Atmosphere />

      {businesses?.length > 0 && <Layer points={businesses} color={BUSINESS_COLOR} onHover={setHover} />}
      {users?.length > 0 && <Layer points={users} color={USER_COLOR} onHover={setHover} />}

      {hover && (
        <Html position={hover.position} center distanceFactor={8} zIndexRange={[40, 0]} style={{ pointerEvents: 'none' }}>
          <div className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap -translate-y-6
            bg-[rgba(8,10,24,0.92)] border border-[rgba(166,168,255,0.3)] text-on-surface shadow-[0_8px_30px_rgba(0,0,0,0.6)]">
            <span className="text-on-surface">{hover.label || 'Unknown'}</span>
            <span className="text-outline"> · {hover.count}</span>
          </div>
        </Html>
      )}

      <OrbitControls
        enablePan={false}
        enableZoom
        minDistance={3.2}
        maxDistance={7}
        autoRotate
        autoRotateSpeed={0.45}
        rotateSpeed={0.5}
      />
    </>
  );
}

export default function ActivityGlobe({ businesses = [], users = [] }) {
  return (
    <Canvas
      camera={{ position: [0, 0.6, 4.6], fov: 42 }}
      dpr={[1, 1.8]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%' }}
    >
      <Scene businesses={businesses} users={users} />
    </Canvas>
  );
}
