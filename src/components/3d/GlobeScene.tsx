import React, { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line as DreiLine } from '@react-three/drei';
import * as THREE from 'three';
import { WeatherStation } from '../../types';

interface GlobeProps {
  stations: WeatherStation[];
  selectedStation: WeatherStation | null;
  onSelectStation: (station: WeatherStation) => void;
}

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function createCyberEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#040916';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
  ctx.lineWidth = 1;

  for (let x = 0; x < canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, canvas.height / 2);
  ctx.lineTo(canvas.width, canvas.height / 2);
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.moveTo(0, canvas.height * 0.37);
  ctx.lineTo(canvas.width, canvas.height * 0.37);
  ctx.moveTo(0, canvas.height * 0.63);
  ctx.lineTo(canvas.width, canvas.height * 0.63);
  ctx.stroke();
  ctx.setLineDash([]);

  const continents = [
    { x: 450, y: 320, rx: 220, ry: 160 },
    { x: 620, y: 640, rx: 140, ry: 200 },
    { x: 1050, y: 300, rx: 140, ry: 100 },
    { x: 1080, y: 550, rx: 170, ry: 190 },
    { x: 1420, y: 320, rx: 290, ry: 180 },
    { x: 1620, y: 720, rx: 130, ry: 110 },
  ];

  continents.forEach(c => {
    const grad = ctx.createRadialGradient(c.x, c.y, 20, c.x, c.y, Math.max(c.rx, c.ry));
    grad.addColorStop(0, 'rgba(10, 30, 65, 0.9)');
    grad.addColorStop(0.7, 'rgba(6, 20, 45, 0.8)');
    grad.addColorStop(1, 'rgba(0, 240, 255, 0.12)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });

  ctx.fillStyle = 'rgba(0, 240, 255, 0.2)';
  for (let i = 0; i < 400; i++) {
    const px = Math.random() * canvas.width;
    const py = Math.random() * canvas.height;
    ctx.beginPath();
    ctx.arc(px, py, Math.random() * 2 + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function TelemetryArc({ start, end, color = '#00f0ff' }: { start: THREE.Vector3; end: THREE.Vector3; color?: string }) {
  const curve = useMemo(() => {
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const distance = start.distanceTo(end);
    mid.normalize().multiplyScalar(2.0 + distance * 0.22);
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [start, end]);

  const points = useMemo(() => {
    return curve.getPoints(40).map(p => [p.x, p.y, p.z] as [number, number, number]);
  }, [curve]);

  const packetRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (packetRef.current) {
      const t = (state.clock.getElapsedTime() * 0.45 + (start.x * 0.2)) % 1;
      const pos = curve.getPoint(t);
      packetRef.current.position.copy(pos);
    }
  });

  return (
    <group>
      <DreiLine
        points={points}
        color={color}
        transparent
        opacity={0.4}
        lineWidth={1.2}
      />
      <mesh ref={packetRef}>
        <sphereGeometry args={[0.016, 8, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function GlobeInner({ stations, selectedStation, onSelectStation }: GlobeProps) {
  const globeGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const [hoveredStation, setHoveredStation] = useState<WeatherStation | null>(null);

  const texture = useMemo(() => createCyberEarthTexture(), []);

  const stationVectors = useMemo(() => {
    return stations.map(s => ({
      station: s,
      pos: latLngToVector3(s.lat, s.lng, 2.01)
    }));
  }, [stations]);

  const featuredArcs = useMemo(() => {
    const primary = stations.find(s => s.id === 'AWS-047');
    if (!primary) return [];
    const pVector = latLngToVector3(primary.lat, primary.lng, 2.01);

    const targets = stations.filter(s => ['AWS-001', 'AWS-017', 'AWS-103', 'AWS-201', 'AWS-248'].includes(s.id));
    return targets.map(t => ({
      id: `${primary.id}-${t.id}`,
      start: pVector,
      end: latLngToVector3(t.lat, t.lng, 2.01),
      color: t.status === 'critical' ? '#ef4444' : t.status === 'warning' ? '#f59e0b' : '#00f0ff'
    }));
  }, [stations]);

  useFrame((_, delta) => {
    if (globeGroupRef.current) {
      globeGroupRef.current.rotation.y += delta * 0.05;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.07;
    }
  });

  return (
    <group ref={globeGroupRef}>
      <mesh>
        <sphereGeometry args={[2.0, 64, 64]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.65}
          metalness={0.25}
          emissive="#02091c"
          emissiveIntensity={0.6}
        />
      </mesh>

      <mesh ref={cloudsRef}>
        <sphereGeometry args={[2.04, 48, 48]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={0.06}
          wireframe
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[2.14, 32, 32]} />
        <meshBasicMaterial
          color="#00f0ff"
          transparent
          opacity={0.08}
          side={THREE.BackSide}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[2.005, 18, 18]} />
        <meshBasicMaterial
          color="#00f0ff"
          transparent
          opacity={0.07}
          wireframe
        />
      </mesh>

      {featuredArcs.map(arc => (
        <TelemetryArc key={arc.id} start={arc.start} end={arc.end} color={arc.color} />
      ))}

      {stationVectors.map(({ station, pos }) => {
        const isSelected = selectedStation?.id === station.id;
        const isHovered = hoveredStation?.id === station.id;
        const color = station.status === 'critical'
          ? '#ef4444'
          : station.status === 'warning'
          ? '#f59e0b'
          : '#10b981';

        const size = isSelected ? 0.045 : isHovered ? 0.04 : station.activeAlerts > 0 ? 0.03 : 0.022;

        return (
          <group key={station.id} position={pos}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectStation(station);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredStation(station);
                document.body.style.cursor = 'pointer';
              }}
              onPointerOut={() => {
                setHoveredStation(null);
                document.body.style.cursor = 'auto';
              }}
            >
              <sphereGeometry args={[size, 16, 16]} />
              <meshBasicMaterial color={isSelected ? '#ffffff' : color} />
            </mesh>

            {(station.status === 'critical' || station.status === 'warning' || isSelected) && (
              <mesh>
                <ringGeometry args={[size * 1.5, size * 2.2, 16]} />
                <meshBasicMaterial
                  color={color}
                  transparent
                  opacity={0.7}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {isHovered && (
              <Html distanceFactor={8} position={[0, 0.12, 0]} center>
                <div className="bg-space-900/95 text-slate-100 px-3 py-1.5 rounded border border-cyan-400/40 shadow-cyan-glow text-xs whitespace-nowrap pointer-events-none backdrop-blur-md">
                  <div className="font-mono font-bold text-cyan-300 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${
                      station.status === 'critical' ? 'bg-red-500' :
                      station.status === 'warning' ? 'bg-amber-400' : 'bg-emerald-400'
                    }`} />
                    {station.id} — {station.name}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                    {station.temperature.toFixed(1)}°C | {station.pressure.toFixed(1)} hPa | {station.humidity}% RH
                  </div>
                  <div className="text-[9px] text-cyan-400/80 uppercase font-mono tracking-wider mt-0.5">
                    Health: {station.healthScore}% • Status: {station.status}
                  </div>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export function GlobeScene({ stations, selectedStation, onSelectStation }: GlobeProps) {
  return (
    <div className="relative w-full h-[540px] md:h-[620px] rounded-2xl overflow-hidden glass-panel border border-cyan-500/20 shadow-2xl">
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-space-900/80 border border-cyan-400/30 text-xs font-mono text-cyan-300 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span>3D AWS DIGITAL TWIN — 248 GLOBAL SENSORS</span>
        </div>
      </div>

      <div className="absolute bottom-4 right-4 z-10 flex items-center gap-3 px-3 py-1.5 rounded-lg bg-space-900/80 border border-slate-700/60 text-[11px] font-mono backdrop-blur-md">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400" /> Healthy
        </span>
        <span className="flex items-center gap-1.5 text-amber-400">
          <span className="w-2 h-2 rounded-full bg-amber-400" /> Warning
        </span>
        <span className="flex items-center gap-1.5 text-red-400">
          <span className="w-2 h-2 rounded-full bg-red-400" /> Critical
        </span>
      </div>

      <Canvas
        camera={{ position: [0, 0, 5.0], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 10, 5]} intensity={1.2} />
        <directionalLight position={[-10, -10, -5]} intensity={0.3} color="#00f0ff" />
        <pointLight position={[0, 0, 4]} intensity={0.5} color="#38bdf8" />
        
        <GlobeInner
          stations={stations}
          selectedStation={selectedStation}
          onSelectStation={onSelectStation}
        />

        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={3.2}
          maxDistance={7.5}
          rotateSpeed={0.5}
          zoomSpeed={0.6}
        />
      </Canvas>
    </div>
  );
}
