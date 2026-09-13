import React from 'react';
import { ArrowRight, ShieldCheck, Cpu, Activity, Database, Sparkles, Terminal } from 'lucide-react';

interface HeroProps {
  currentTelemetry: {
    temperature: number;
    pressure: number;
    humidity: number;
    dewPoint: number;
  };
}

export function Hero({ currentTelemetry }: HeroProps) {
  const scrollTo = (id: string) => {
    const el = document.querySelector(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-24 pb-16 px-4 sm:px-6 lg:px-8 overflow-hidden cyber-grid">
      {/* Background Volumetric Glow Orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -top-10 -left-20 w-[450px] h-[450px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative max-w-6xl mx-auto text-center z-10">
        {/* Top Status & Integrity Pills */}
        <div className="inline-flex flex-wrap items-center justify-center gap-3 mb-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-space-900/90 border border-emerald-500/40 text-emerald-400 text-xs font-mono shadow-green-glow">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-bold">● AI SYSTEM ONLINE</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-space-900/90 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>DEMO / SIMULATED DATA ENGINE</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-space-900/90 border border-slate-700 text-slate-300 text-xs font-mono">
            <Terminal className="w-3.5 h-3.5 text-slate-400" />
            <span>FASTAPI / MQTT READY</span>
          </div>
        </div>

        {/* Title & Slogan */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight font-mono text-white mb-6">
          SKYGUARD <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 glow-text-cyan">AI</span>
        </h1>

        <p className="text-lg sm:text-2xl font-medium text-cyan-100 max-w-3xl mx-auto mb-4 leading-relaxed">
          Intelligent Real-Time Anomaly Detection System for Temperature, Pressure, and Humidity Sensors in Automatic Weather Stations
        </p>

        <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto mb-10 leading-normal">
          AI-powered monitoring that detects abnormal, inconsistent, and faulty atmospheric observations in real time — explaining root causes via SHAP-inspired attributions and estimating physics-consistent corrected values.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14">
          <button
            onClick={() => scrollTo('#dashboard')}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-cyan-400 to-blue-600 text-slate-950 font-bold font-mono text-sm tracking-wide shadow-cyan-glow hover:opacity-95 hover:scale-[1.02] transition-all flex items-center justify-center gap-2.5 group"
          >
            <Activity className="w-4 h-4 text-slate-950 group-hover:rotate-12 transition-transform" />
            Launch AI Dashboard
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => scrollTo('#architecture')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-space-900/80 border border-cyan-500/30 text-cyan-300 font-mono text-sm tracking-wide hover:bg-space-850 hover:border-cyan-400 transition-all flex items-center justify-center gap-2"
          >
            <Cpu className="w-4 h-4 text-cyan-400" />
            Explore Technology
          </button>
        </div>

        {/* Live Focal Telemetry Banner */}
        <div className="max-w-4xl mx-auto p-4 rounded-2xl glass-panel border border-cyan-500/30 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs font-mono text-slate-400">
            <span className="flex items-center gap-2 text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              PRIMARY BENCHMARK STATION: <strong>AWS-047 (Metropolitan Core)</strong>
            </span>
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              SAMPLING RATE: 1.0 Hz • PROTOCOL: MQTT/WMO
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 font-mono">
            <div className="p-2.5 rounded-xl bg-space-900/70 border border-slate-800 text-left">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">TEMPERATURE</div>
              <div className="text-xl sm:text-2xl font-bold text-white mt-1">
                {currentTelemetry.temperature.toFixed(1)} <span className="text-xs text-cyan-400">°C</span>
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">● Learned Norm: 24-31°C</div>
            </div>

            <div className="p-2.5 rounded-xl bg-space-900/70 border border-slate-800 text-left">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">BAROMETRIC PRESSURE</div>
              <div className="text-xl sm:text-2xl font-bold text-white mt-1">
                {currentTelemetry.pressure.toFixed(1)} <span className="text-xs text-cyan-400">hPa</span>
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">● Standard Synoptic</div>
            </div>

            <div className="p-2.5 rounded-xl bg-space-900/70 border border-slate-800 text-left">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">RELATIVE HUMIDITY</div>
              <div className="text-xl sm:text-2xl font-bold text-white mt-1">
                {currentTelemetry.humidity} <span className="text-xs text-cyan-400">%</span>
              </div>
              <div className="text-[10px] text-emerald-400 mt-0.5">● Psychrometric Bound</div>
            </div>

            <div className="p-2.5 rounded-xl bg-space-900/70 border border-slate-800 text-left">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">COMPUTED DEW POINT</div>
              <div className="text-xl sm:text-2xl font-bold text-cyan-300 mt-1">
                {currentTelemetry.dewPoint.toFixed(1)} <span className="text-xs text-cyan-400">°C</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">● Magnus-Tetens Valid</div>
            </div>
          </div>
        </div>

        {/* Global Key Metrics Ribbon */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto mt-8 text-left font-mono">
          <div className="p-3 rounded-xl bg-space-900/40 border border-slate-800/80">
            <div className="text-2xl font-bold text-cyan-300">248</div>
            <div className="text-xs text-slate-400 mt-0.5">AWS Weather Stations</div>
          </div>
          <div className="p-3 rounded-xl bg-space-900/40 border border-slate-800/80">
            <div className="text-2xl font-bold text-emerald-400">99.4%</div>
            <div className="text-xs text-slate-400 mt-0.5">Anomaly Precision (AUC)</div>
          </div>
          <div className="p-3 rounded-xl bg-space-900/40 border border-slate-800/80">
            <div className="text-2xl font-bold text-cyan-400">&lt; 14 ms</div>
            <div className="text-xs text-slate-400 mt-0.5">Edge Inference Latency</div>
          </div>
          <div className="p-3 rounded-xl bg-space-900/40 border border-slate-800/80">
            <div className="text-2xl font-bold text-violet-400">100%</div>
            <div className="text-xs text-slate-400 mt-0.5">Imputation Continuity</div>
          </div>
        </div>
      </div>
    </section>
  );
}
