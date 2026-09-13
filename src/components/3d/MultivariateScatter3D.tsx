import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
import * as THREE from 'three';

interface ScatterPoint {
  temp: number;
  press: number;
  humidity: number;
  isAnomaly?: boolean;
}

interface MultivariateScatterProps {
  currentObservation: {
    temp: number;
    press: number;
    humidity: number;
    isAnomaly: boolean;
    anomalyScore: number;
  };
}

// Coordinate mapping functions
// Temp: [-20, 70] -> [-2.5, 2.5]
function mapTemp(t: number): number {
  return ((t - 25) / 45) * 2.5;
}
// Pressure: [850, 1100] -> [-2.5, 2.5]
function mapPress(p: number): number {
  return ((p - 1012.4) / 100) * 2.5;
}
// Humidity: [0, 100] -> [-2.5, 2.5]
function mapHum(h: number): number {
  return ((h - 60) / 40) * 2.5;
}

function ScatterCloud({ currentObservation }: MultivariateScatterProps) {
  const groupRef = useRef<THREE.Group>(null);
  const pulseRef = useRef<THREE.Mesh>(null);

  // Generate normal atmospheric physical cluster points
  const normalPoints = useMemo(() => {
    const points: [number, number, number][] = [];
    for (let i = 0; i < 300; i++) {
      // Normal temperature around 15°C - 32°C
      const t = 24.0 + (Math.random() - 0.5) * 16.0;
      // Correlated humidity
      const h = Math.max(25, Math.min(92, 72 - (t - 24) * 2.2 + (Math.random() - 0.5) * 16));
      // Normal synoptic pressure
      const p = 1013.0 + (Math.random() - 0.5) * 14.0;

      points.push([mapTemp(t), mapPress(p), mapHum(h)]);
    }
    return points;
  }, []);

  // Historical anomalies outside cluster
  const anomalyPoints = useMemo(() => {
    return [
      { t: 54.2, p: 1010.0, h: 96, label: 'Superheat + Saturation' },
      { t: 38.0, p: 963.0, h: 22, label: 'Unphysical Barometric Vacuum' },
      { t: -18.5, p: 1045.0, h: 100, label: 'Sub-zero Hygrometer Glaze' },
    ].map(a => ({
      ...a,
      coords: [mapTemp(a.t), mapPress(a.p), mapHum(a.h)] as [number, number, number]
    }));
  }, []);

  const currentCoords = useMemo<[number, number, number]>(() => {
    return [
      mapTemp(currentObservation.temp),
      mapPress(currentObservation.press),
      mapHum(currentObservation.humidity)
    ];
  }, [currentObservation.temp, currentObservation.press, currentObservation.humidity]);

  useFrame((state) => {
    if (pulseRef.current) {
      const scale = 1.0 + Math.sin(state.clock.getElapsedTime() * 4) * 0.35;
      pulseRef.current.scale.set(scale, scale, scale);
    }
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.04;
    }
  });

  return (
    <group ref={groupRef}>
      {/* 3D Bounding Box Cube Wireframe */}
      <mesh>
        <boxGeometry args={[5.2, 5.2, 5.2]} />
        <meshBasicMaterial color="#00f0ff" wireframe transparent opacity={0.12} />
      </mesh>

      {/* Primary Coordinate Axes */}
      <Line
        points={[[-2.6, -2.6, -2.6], [2.6, -2.6, -2.6]]}
        color="#00f0ff"
        lineWidth={2}
      />
      <Line
        points={[[-2.6, -2.6, -2.6], [-2.6, 2.6, -2.6]]}
        color="#10b981"
        lineWidth={2}
      />
      <Line
        points={[[-2.6, -2.6, -2.6], [-2.6, -2.6, 2.6]]}
        color="#8b5cf6"
        lineWidth={2}
      />

      {/* Axis Text Annotations */}
      <Html position={[2.7, -2.6, -2.6]}>
        <span className="text-[10px] font-mono text-cyan-400 font-bold bg-space-950/80 px-1 py-0.5 rounded border border-cyan-500/30">
          X: Temp (°C)
        </span>
      </Html>
      <Html position={[-2.6, 2.7, -2.6]}>
        <span className="text-[10px] font-mono text-emerald-400 font-bold bg-space-950/80 px-1 py-0.5 rounded border border-emerald-500/30">
          Y: Pressure (hPa)
        </span>
      </Html>
      <Html position={[-2.6, -2.6, 2.7]}>
        <span className="text-[10px] font-mono text-violet-400 font-bold bg-space-950/80 px-1 py-0.5 rounded border border-violet-500/30">
          Z: Humidity (%)
        </span>
      </Html>

      {/* Normal Physical Distribution Cloud */}
      {normalPoints.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.45} />
        </mesh>
      ))}

      {/* Learned Normal Manifold Ellipsoid Shell */}
      <mesh position={[mapTemp(25), mapPress(1012.4), mapHum(65)]}>
        <sphereGeometry args={[1.5, 24, 24]} />
        <meshStandardMaterial
          color="#00f0ff"
          transparent
          opacity={0.06}
          wireframe
        />
      </mesh>

      {/* Historical Anomaly Points */}
      {anomalyPoints.map((anom, idx) => (
        <group key={idx} position={anom.coords}>
          <mesh>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color="#f59e0b" />
          </mesh>
          <Html distanceFactor={10} position={[0, 0.15, 0]}>
            <div className="text-[9px] font-mono text-amber-300 bg-space-950/90 px-1.5 py-0.5 rounded border border-amber-500/40 whitespace-nowrap">
              {anom.label}
            </div>
          </Html>
        </group>
      ))}

      {/* Live Current Observation Point (Interactive with sliders) */}
      <group position={currentCoords}>
        <mesh>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshBasicMaterial color={currentObservation.isAnomaly ? '#ef4444' : '#00f0ff'} />
        </mesh>
        
        {/* Pulsing indicator ring */}
        <mesh ref={pulseRef}>
          <ringGeometry args={[0.13, 0.18, 16]} />
          <meshBasicMaterial
            color={currentObservation.isAnomaly ? '#ef4444' : '#00f0ff'}
            transparent
            opacity={0.8}
            side={THREE.DoubleSide}
          />
        </mesh>

        <Html distanceFactor={7} position={[0, 0.22, 0]} center>
          <div className={`px-2.5 py-1 rounded font-mono text-xs shadow-lg whitespace-nowrap backdrop-blur-md border ${
            currentObservation.isAnomaly
              ? 'bg-red-950/90 text-red-200 border-red-500/50 shadow-red-glow'
              : 'bg-cyan-950/90 text-cyan-200 border-cyan-500/50 shadow-cyan-glow'
          }`}>
            <span className="font-bold">
              {currentObservation.isAnomaly ? 'ANOMALY OBSERVATION' : 'LIVE READING'}
            </span>
            <div className="text-[10px] opacity-80">
              Score: {currentObservation.anomalyScore}%
            </div>
          </div>
        </Html>
      </group>
    </group>
  );
}

export function MultivariateScatter3D({ currentObservation }: MultivariateScatterProps) {
  return (
    <div className="relative w-full h-[460px] md:h-[520px] rounded-2xl overflow-hidden glass-panel border border-cyan-500/20">
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <h4 className="text-xs font-mono font-bold text-cyan-300 tracking-wider uppercase">
          MULTIVARIATE ATMOSPHERIC CONSISTENCY — 3D SCATTER
        </h4>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Learned 3D atmospheric manifold vs real-time observation coordinates
        </p>
      </div>

      <div className="absolute top-4 right-4 z-10 flex items-center gap-2 text-[10px] font-mono bg-space-950/80 px-2.5 py-1 rounded border border-slate-700/60 backdrop-blur-md">
        <span className="w-2 h-2 rounded-full bg-cyan-400 opacity-60" /> Normal Manifold
        <span className="w-2 h-2 rounded-full bg-amber-400 ml-1.5" /> Outlier
        <span className="w-2 h-2 rounded-full bg-red-500 ml-1.5" /> Current
      </div>

      <Canvas
        camera={{ position: [4.5, 3.8, 5.2], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.6} />
        <pointLight position={[5, 5, 5]} intensity={1.0} />
        <ScatterCloud currentObservation={currentObservation} />
        <OrbitControls
          enableZoom={true}
          minDistance={3.5}
          maxDistance={12}
          rotateSpeed={0.7}
        />
      </Canvas>
    </div>
  );
}
