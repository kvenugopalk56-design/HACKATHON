import React, { useState } from 'react';
import { Activity, ShieldCheck, BatteryCharging, Radio, Wrench, AlertCircle, Clock, Calendar } from 'lucide-react';
import { SensorHealthMetrics } from '../types';

interface SensorHealthProps {
  metrics: SensorHealthMetrics;
  selectedStationId: string;
  onSelectStation: (id: string) => void;
}

// Circular SVG Progress Gauge
function CircularGauge({
  value,
  label,
  size = 110,
  strokeWidth = 9,
  color = '#00f0ff',
  sublabel
}: {
  value: number;
  label: string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  sublabel?: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (value / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center font-mono">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1e293b"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Animated progress circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center percentage label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold text-white">
            {value}<span className="text-xs text-slate-400 font-normal">%</span>
          </span>
          {sublabel && (
            <span className="text-[9px] text-slate-400 font-medium">
              {sublabel}
            </span>
          )}
        </div>
      </div>

      <div className="mt-2 text-xs font-semibold text-slate-200 text-center">
        {label}
      </div>
    </div>
  );
}

export function SensorHealth({ metrics, selectedStationId, onSelectStation }: SensorHealthProps) {
  const stationOptions = [
    { id: 'AWS-047', label: 'AWS-047 (Metropolitan Core)' },
    { id: 'AWS-001', label: 'AWS-001 (Alpine High Altitude)' },
    { id: 'AWS-017', label: 'AWS-017 (Pacific Marine)' },
    { id: 'AWS-103', label: 'AWS-103 (Desert Basin Arid)' },
    { id: 'AWS-201', label: 'AWS-201 (Equatorial Rainforest)' },
    { id: 'AWS-248', label: 'AWS-248 (Arctic Permafrost)' },
  ];

  return (
    <section id="sensor-health" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Activity className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                PREDICTIVE HARDWARE TELEMETRY
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              SENSOR HEALTH & DEGRADATION PROGNOSTICS
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-400">SELECT STATION:</span>
            <select
              value={selectedStationId}
              onChange={(e) => onSelectStation(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-space-900 border border-cyan-500/30 text-cyan-300 text-xs font-mono focus:outline-none focus:border-cyan-400"
            >
              {stationOptions.map(opt => (
                <option key={opt.id} value={opt.id} className="bg-space-950 text-slate-200">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Big Overall Health Banner + Gauges Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8 items-center">
          {/* Big Master Health Gauge (4 cols) */}
          <div className="lg:col-span-4 p-6 rounded-2xl bg-space-950/70 border border-cyan-500/30 flex flex-col items-center justify-center text-center">
            <div className="text-[11px] font-mono text-cyan-300 uppercase tracking-wider mb-4">
              STATION OVERALL SYSTEM INTEGRITY
            </div>
            
            <CircularGauge
              value={metrics.overallHealth}
              label={metrics.stationId}
              size={170}
              strokeWidth={14}
              color={metrics.overallHealth > 85 ? '#10b981' : metrics.overallHealth > 65 ? '#f59e0b' : '#ef4444'}
              sublabel="NOMINAL"
            />

            <div className="mt-4 pt-3 border-t border-slate-800 w-full flex justify-around text-xs font-mono">
              <div>
                <div className="text-[10px] text-slate-400">HARDWARE CLASS</div>
                <div className="text-slate-200 font-bold">WMO Class 1</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">UPTIME</div>
                <div className="text-emerald-400 font-bold">99.98%</div>
              </div>
            </div>
          </div>

          {/* Subsystem Sub-Gauges (8 cols) */}
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="p-4 rounded-xl bg-space-950/40 border border-slate-800 flex flex-col items-center">
              <CircularGauge
                value={metrics.temperatureSensor}
                label="Temp Sensor"
                size={95}
                color="#00f0ff"
              />
              <span className="text-[9px] font-mono text-slate-500 mt-1">PT100 RTD</span>
            </div>

            <div className="p-4 rounded-xl bg-space-950/40 border border-slate-800 flex flex-col items-center">
              <CircularGauge
                value={metrics.pressureSensor}
                label="Pressure Sensor"
                size={95}
                color="#38bdf8"
              />
              <span className="text-[9px] font-mono text-slate-500 mt-1">Piezoresistive</span>
            </div>

            <div className="p-4 rounded-xl bg-space-950/40 border border-slate-800 flex flex-col items-center">
              <CircularGauge
                value={metrics.humiditySensor}
                label="Humidity Sensor"
                size={95}
                color="#10b981"
              />
              <span className="text-[9px] font-mono text-slate-500 mt-1">Capacitive Poly</span>
            </div>

            <div className="p-4 rounded-xl bg-space-950/40 border border-slate-800 flex flex-col items-center">
              <CircularGauge
                value={metrics.communication}
                label="Communication"
                size={95}
                color="#a855f7"
              />
              <span className="text-[9px] font-mono text-slate-500 mt-1">LTE-M / LoRa</span>
            </div>

            <div className="p-4 rounded-xl bg-space-950/40 border border-slate-800 flex flex-col items-center col-span-2 sm:col-span-1">
              <CircularGauge
                value={metrics.powerSystem}
                label="Power / Battery"
                size={95}
                color="#f59e0b"
              />
              <span className="text-[9px] font-mono text-slate-500 mt-1">LiFePO4 Solar</span>
            </div>
          </div>
        </div>

        {/* Maintenance Diagnostics Ribbon */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-800 font-mono">
          <div className="p-4 rounded-xl bg-space-950/70 border border-slate-800 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">MAINTENANCE RISK</div>
              <div className="text-base font-bold text-emerald-400">
                {metrics.maintenanceRisk} RISK LEVEL
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-space-950/70 border border-slate-800 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">ESTIMATED DEGRADATION</div>
              <div className="text-base font-bold text-cyan-300">
                {metrics.estimatedDegradationPerMonth}% / month
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-space-950/70 border border-slate-800 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-[10px] text-slate-400 uppercase">RECOMMENDED INSPECTION</div>
              <div className="text-base font-bold text-amber-300">
                In {metrics.recommendedInspectionDays} days
              </div>
            </div>
          </div>
        </div>

        {/* Footer Disclaimer */}
        <div className="mt-6 flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span>Prognostics model: Exponential Kalman Filter (EKF) state estimation</span>
          <span className="px-2 py-0.5 rounded bg-space-950 border border-slate-800 text-slate-400">
            DEMO / SIMULATED HEALTH VALUES
          </span>
        </div>
      </div>
    </section>
  );
}
