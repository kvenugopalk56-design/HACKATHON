import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line as DreiLine } from '@react-three/drei';
import * as THREE from 'three';

function CoreMesh() {
  const outerGeodesicRef = useRef<THREE.Mesh>(null);
  const innerNucleusRef = useRef<THREE.Mesh>(null);
  const ring1Ref = useRef<THREE.Group>(null);
  const ring2Ref = useRef<THREE.Group>(null);
  const ring3Ref = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (outerGeodesicRef.current) {
      outerGeodesicRef.current.rotation.x += delta * 0.15;
      outerGeodesicRef.current.rotation.y += delta * 0.2;
    }
    if (innerNucleusRef.current) {
      const pulse = 1.0 + Math.sin(state.clock.getElapsedTime() * 3) * 0.15;
      innerNucleusRef.current.scale.set(pulse, pulse, pulse);
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z += delta * 0.25;
    if (ring2Ref.current) ring2Ref.current.rotation.x -= delta * 0.18;
    if (ring3Ref.current) ring3Ref.current.rotation.y += delta * 0.22;
  });

  return (
    <group>
      {/* Central Glowing AI Neural Nucleus */}
      <mesh ref={innerNucleusRef}>
        <sphereGeometry args={[0.7, 32, 32]} />
        <meshStandardMaterial
          color="#00f0ff"
          emissive="#00f0ff"
          emissiveIntensity={1.8}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Geodesic Neural Lattice Cage */}
      <mesh ref={outerGeodesicRef}>
        <icosahedronGeometry args={[1.35, 2]} />
        <meshBasicMaterial
          color="#8b5cf6"
          wireframe
          transparent
          opacity={0.35}
        />
      </mesh>

      {/* Atmospheric Data Orbit Ring 1 */}
      <group ref={ring1Ref}>
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[2.2, 0.015, 16, 64]} />
          <meshBasicMaterial color="#00f0ff" transparent opacity={0.4} />
        </mesh>
        <mesh position={[2.2, 0, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#10b981" />
        </mesh>
        <mesh position={[-2.2, 0, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#00f0ff" />
        </mesh>
      </group>

      {/* Atmospheric Data Orbit Ring 2 */}
      <group ref={ring2Ref}>
        <mesh rotation={[0, Math.PI / 4, Math.PI / 6]}>
          <torusGeometry args={[2.8, 0.015, 16, 64]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.3} />
        </mesh>
        <mesh position={[0, 2.8, 0]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[0, -2.8, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshBasicMaterial color="#10b981" />
        </mesh>
      </group>

      {/* Synaptic Connection Lines converging to core */}
      {[-2.2, 2.2, 0, 1.8, -1.8].map((x, i) => (
        <DreiLine
          key={i}
          points={[[x, (i % 2 === 0 ? 1.5 : -1.5), (i - 2) * 0.8], [0, 0, 0]]}
          color="#00f0ff"
          transparent
          opacity={0.25}
          lineWidth={1.2}
        />
      ))}

      {/* Ambient Neural Particle Field */}
      {Array.from({ length: 60 }).map((_, idx) => {
        const phi = Math.random() * Math.PI * 2;
        const costheta = Math.random() * 2 - 1;
        const u = Math.random();
        const theta = Math.acos(costheta);
        const r = 1.6 + u * 1.8;
        const px = r * Math.sin(theta) * Math.cos(phi);
        const py = r * Math.sin(theta) * Math.sin(phi);
        const pz = r * Math.cos(theta);

        return (
          <mesh key={idx} position={[px, py, pz]}>
            <sphereGeometry args={[0.02, 6, 6]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.6} />
          </mesh>
        );
      })}

      <Html position={[0, -1.8, 0]} center>
        <div className="bg-space-950/90 text-cyan-300 font-mono text-[11px] px-3 py-1 rounded-full border border-cyan-500/40 shadow-cyan-glow whitespace-nowrap">
          CENTRAL AUTONOMOUS RESILIENCE NUCLEUS
        </div>
      </Html>
    </group>
  );
}

export function CentralAICore3D() {
  return (
    <div className="relative w-full h-[460px] md:h-[520px] rounded-2xl overflow-hidden glass-panel border border-cyan-500/30 shadow-2xl">
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <span className="text-[10px] font-mono text-cyan-400 bg-space-900/80 px-2.5 py-1 rounded border border-cyan-500/30">
          ● REAL-TIME SYNAPTIC TELEMETRY HARVEST
        </span>
      </div>

      <Canvas
        camera={{ position: [0, 0, 5.8], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.4} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#00f0ff" />
        <pointLight position={[-10, -10, -10]} intensity={0.8} color="#8b5cf6" />
        <CoreMesh />
        <OrbitControls
          enableZoom={false}
          autoRotate={false}
          rotateSpeed={0.5}
        />
      </Canvas>
    </div>
  );
}
