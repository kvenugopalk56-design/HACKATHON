import React, { useState } from 'react';
import { Thermometer, Gauge, Droplets, Wind, TrendingUp, TrendingDown, RefreshCw, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AnomalyDetectionResult } from '../types';

interface LiveDashboardProps {
  telemetry: {
    temperature: number;
    pressure: number;
    humidity: number;
    dewPoint: number;
    timestamp: string;
  };
  metrics: {
    total: number;
    healthy: number;
    warning: number;
    critical: number;
  };
  detectionResult: AnomalyDetectionResult;
  history: {
    temp: number[];
    press: number[];
    humidity: number[];
  };
  onRefreshTick: () => void;
  isAutoStreaming: boolean;
  onToggleAutoStreaming: () => void;
}

// Generates an SVG sparkline path from an array of numbers
function renderSparkline(values: number[], minVal?: number, maxVal?: number, strokeColor = '#00f0ff'): JSX.Element {
  if (!values || values.length < 2) {
    return <div className="h-10 text-xs text-slate-500 flex items-center justify-center">Buffering...</div>;
  }

  const width = 140;
  const height = 40;
  const min = minVal ?? Math.min(...values);
  const max = maxVal ?? Math.max(...values);
  const range = max - min || 1;

  const points = values.map((val, idx) => {
    const x = (idx / (values.length - 1)) * width;
    const y = height - ((val - min) / range) * (height - 8) - 4;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={`sparkGrad-${strokeColor.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.4" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      {/* Active pulse marker on latest point */}
      {values.length > 0 && (
        <circle
          cx={width}
          cy={height - ((values[values.length - 1] - min) / range) * (height - 8) - 4}
          r="3"
          fill={strokeColor}
          className="animate-ping"
        />
      )}
    </svg>
  );
}

export function LiveDashboard({
  telemetry,
  metrics,
  detectionResult,
  history,
  onRefreshTick,
  isAutoStreaming,
  onToggleAutoStreaming
}: LiveDashboardProps) {
  const [lastRefreshed, setLastRefreshed] = useState('Just now');

  const handleManualRefresh = () => {
    onRefreshTick();
    setLastRefreshed('Just now');
  };

  return (
    <section id="dashboard" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-wide">
              SKYGUARD AI — LIVE OBSERVATION NETWORK
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40">
              REAL-TIME TELEMETRY
            </span>
          </div>
          <p className="text-sm text-slate-400 font-mono mt-1">
            Autonomous state evaluation of benchmark station AWS-047 and 247 federated AWS nodes
          </p>
        </div>

        {/* Streaming & Refresh Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleAutoStreaming}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-2 transition-all ${
              isAutoStreaming
                ? 'bg-cyan-950/80 border-cyan-400 text-cyan-300 shadow-cyan-glow'
                : 'bg-space-900 border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isAutoStreaming ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`} />
            {isAutoStreaming ? 'Live Stream Active (2.5s)' : 'Live Stream Paused'}
          </button>

          <button
            onClick={handleManualRefresh}
            className="p-2 rounded-lg bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors"
            title="Poll Next Observation Tick"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Network Station Status Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-8">
        <div className="p-4 rounded-xl glass-panel border border-cyan-500/20 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-slate-400">TOTAL AWS STATIONS</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-cyan-300 mt-1">
              {metrics.total}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
            <span className="font-mono text-xs font-bold text-cyan-400">AWS</span>
          </div>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-emerald-500/20 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-slate-400">HEALTHY STATIONS</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-emerald-400 mt-1">
              {metrics.healthy}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-amber-500/20 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-slate-400">WARNING STATIONS</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-amber-400 mt-1">
              {metrics.warning}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-red-500/20 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-slate-400">CRITICAL ANOMALIES</div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-red-400 mt-1">
              {metrics.critical}
            </div>
          </div>
          <div className="w-10 h-10 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-red-400" />
          </div>
        </div>
      </div>

      {/* Primary Sensor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* TEMPERATURE SENSOR CARD */}
        <div className={`p-5 rounded-2xl transition-all border ${
          detectionResult.isAnomaly && detectionResult.observed.temperature > 40
            ? 'glass-panel-danger border-red-500/40 shadow-red-glow'
            : 'glass-panel border-cyan-500/20 hover:border-cyan-400/40'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                <Thermometer className="w-4 h-4 text-cyan-400" />
              </div>
              <span className="font-mono text-xs text-slate-300 font-semibold tracking-wider">
                TEMPERATURE
              </span>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              telemetry.temperature > 50 || telemetry.temperature < -10
                ? 'bg-red-950 text-red-300 border border-red-500/40'
                : 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
            }`}>
              {telemetry.temperature > 50 ? 'OUT OF BOUNDS' : 'OPTIMAL'}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-4xl sm:text-5xl font-extrabold font-mono text-white tracking-tight">
                {telemetry.temperature.toFixed(1)}
              </span>
              <span className="text-base font-mono text-cyan-400 ml-1.5 font-bold">°C</span>
            </div>
            {renderSparkline(history.temp, 20, 35, telemetry.temperature > 50 ? '#ef4444' : '#00f0ff')}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <div className="flex items-center gap-1 text-cyan-300">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+0.2°C / hr (Diurnal cycle)</span>
            </div>
            <span>Updated: Just now</span>
          </div>
        </div>

        {/* PRESSURE SENSOR CARD */}
        <div className={`p-5 rounded-2xl transition-all border ${
          detectionResult.isAnomaly && detectionResult.observed.pressure < 980
            ? 'glass-panel-danger border-red-500/40 shadow-red-glow'
            : 'glass-panel border-cyan-500/20 hover:border-cyan-400/40'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                <Gauge className="w-4 h-4 text-cyan-400" />
              </div>
              <span className="font-mono text-xs text-slate-300 font-semibold tracking-wider">
                BAROMETRIC PRESSURE
              </span>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              telemetry.pressure < 970
                ? 'bg-red-950 text-red-300 border border-red-500/40'
                : 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
            }`}>
              {telemetry.pressure < 970 ? 'UNPHYSICAL VACUUM' : 'STABLE SYNOPTIC'}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-4xl sm:text-5xl font-extrabold font-mono text-white tracking-tight">
                {telemetry.pressure.toFixed(1)}
              </span>
              <span className="text-base font-mono text-cyan-400 ml-1.5 font-bold">hPa</span>
            </div>
            {renderSparkline(history.press, 1005, 1020, telemetry.pressure < 970 ? '#ef4444' : '#38bdf8')}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <div className="flex items-center gap-1 text-slate-300">
              <TrendingDown className="w-3.5 h-3.5 text-sky-400" />
              <span>-0.1 hPa / hr (Synoptic gradient)</span>
            </div>
            <span>Updated: Just now</span>
          </div>
        </div>

        {/* HUMIDITY SENSOR CARD */}
        <div className={`p-5 rounded-2xl transition-all border ${
          detectionResult.isAnomaly && detectionResult.observed.humidity > 95 && detectionResult.observed.temperature > 40
            ? 'glass-panel-danger border-red-500/40 shadow-red-glow'
            : 'glass-panel border-cyan-500/20 hover:border-cyan-400/40'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                <Droplets className="w-4 h-4 text-cyan-400" />
              </div>
              <span className="font-mono text-xs text-slate-300 font-semibold tracking-wider">
                RELATIVE HUMIDITY
              </span>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-500/30">
              PHYSICAL RANGE
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-2">
            <div>
              <span className="text-4xl sm:text-5xl font-extrabold font-mono text-white tracking-tight">
                {telemetry.humidity}
              </span>
              <span className="text-base font-mono text-cyan-400 ml-1.5 font-bold">%</span>
            </div>
            {renderSparkline(history.humidity, 50, 95, '#10b981')}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <div className="flex items-center gap-1 text-emerald-300">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>-0.4% / hr (Psychrometric coupling)</span>
            </div>
            <span>Dew Point: {telemetry.dewPoint.toFixed(1)}°C</span>
          </div>
        </div>
      </div>
    </section>
  );
}
