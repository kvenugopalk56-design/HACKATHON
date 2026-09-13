import React from 'react';
import { Sparkles, Globe, Cpu, ShieldCheck, ArrowRight, Zap, RefreshCw, Layers } from 'lucide-react';
import { CentralAICore3D } from './3d/CentralAICore3D';

export function GrandChallenge() {
  return (
    <section id="grand-challenge" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-8 sm:p-12 rounded-3xl glass-panel-glow border border-cyan-500/30 shadow-2xl relative overflow-hidden">
        {/* Background Radial Glow */}
        <div className="absolute -top-32 -left-32 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-[600px] h-[600px] bg-violet-500/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="text-center max-w-4xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-space-950 border border-cyan-500/40 text-cyan-300 font-mono text-xs mb-4 shadow-cyan-glow">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>METEOROLOGICAL AI GRAND CHALLENGE</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold font-mono text-white tracking-tight leading-tight">
            CAN AI BUILD A <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 glow-text-cyan">SELF-AWARE</span> WEATHER NETWORK?
          </h2>

          <p className="text-base sm:text-xl text-slate-300 font-medium font-sans mt-4 max-w-2xl mx-auto">
            "Transforming raw atmospheric observations into trustworthy, explainable and resilient environmental intelligence."
          </p>
        </div>

        {/* 3D Central AI Core Visual Twin */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-10">
          <div className="lg:col-span-7">
            <CentralAICore3D />
          </div>

          <div className="lg:col-span-5 space-y-4 font-mono text-xs">
            <div className="p-5 rounded-2xl bg-space-950/80 border border-cyan-500/30">
              <div className="flex items-center gap-2 text-cyan-300 font-bold mb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>1. AUTONOMOUS TRIAGE & SELF-HEALING</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                When an AWS node detects local transducer failure, the network reconfigures spatial kriging weights, isolating the corrupted station while seamlessly imputing physics-consistent values for numerical weather models without interrupting service.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-space-950/80 border border-cyan-500/30">
              <div className="flex items-center gap-2 text-cyan-300 font-bold mb-2">
                <Cpu className="w-4 h-4 text-cyan-400" />
                <span>2. DISTRIBUTED EDGE CONSENSUS</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Peer stations cross-correlate localized pressure tendencies. If three adjacent stations corroborate a rapid 4.0 hPa barometric drop, the system confirms a genuine micro-convective squall rather than isolated instrument errors.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-space-950/80 border border-cyan-500/30">
              <div className="flex items-center gap-2 text-cyan-300 font-bold mb-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>3. EXPLAINABLE TRUST AT PLANETARY SCALE</span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                No 'black-box' rejections: every flagged observation is accompanied by an open SHAP-inspired mathematical attribution breakdown, providing meteorologists with complete auditability and verifiable physics.
              </p>
            </div>
          </div>
        </div>

        {/* Vision Statement Quote */}
        <div className="p-6 rounded-2xl bg-space-950/90 border border-slate-800 text-center max-w-3xl mx-auto">
          <p className="text-sm font-mono text-slate-300 italic">
            "Weather observation networks are the sensory nervous system of planet Earth. By equipping every weather station with embedded intelligence, we transition from passive data collection to an active, resilient planetary immune system."
          </p>
          <div className="mt-3 text-xs font-mono text-cyan-400 font-bold">
            — SKYGUARD AI RESEARCH MANIFESTO
          </div>
        </div>
      </div>
    </section>
  );
}
