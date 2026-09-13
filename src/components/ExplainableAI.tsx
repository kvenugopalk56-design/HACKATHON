import React from 'react';
import { HelpCircle, Brain, Info, Layers, CheckCircle } from 'lucide-react';
import { FeatureAttribution } from '../types';

interface ExplainableAIProps {
  attribution: FeatureAttribution;
  isAnomaly: boolean;
  rootCause: string;
  detailedExplanation: string;
}

export function ExplainableAI({
  attribution,
  isAnomaly,
  rootCause,
  detailedExplanation
}: ExplainableAIProps) {
  const features = [
    {
      name: 'Temperature Deviation',
      pct: attribution.temperatureDeviation,
      color: 'from-red-500 to-rose-400',
      textColor: 'text-rose-400',
      desc: 'Local Z-score departure relative to learned diurnal thermal baseline'
    },
    {
      name: 'Temporal Inconsistency',
      pct: attribution.temporalInconsistency,
      color: 'from-amber-500 to-orange-400',
      textColor: 'text-amber-400',
      desc: 'First and second derivative (dT/dt) exceeding WMO rate-of-change thresholds'
    },
    {
      name: 'Humidity Relationship',
      pct: attribution.humidityRelationship,
      color: 'from-cyan-500 to-blue-400',
      textColor: 'text-cyan-400',
      desc: 'Psychrometric cross-covariance violation (Clausius-Clapeyron saturation deficit)'
    },
    {
      name: 'Pressure Relationship',
      pct: attribution.pressureRelationship,
      color: 'from-emerald-500 to-teal-400',
      textColor: 'text-emerald-400',
      desc: 'Barometric tendency discrepancy relative to synoptic pressure gradient'
    },
    {
      name: 'Spatial Inconsistency',
      pct: attribution.spatialInconsistency,
      color: 'from-violet-500 to-purple-400',
      textColor: 'text-violet-400',
      desc: 'Residual divergence against regional spatial kriging neighbor consensus'
    }
  ];

  return (
    <section id="explainability" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/25 shadow-2xl relative overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Brain className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                EXPLAINABLE AI (XAI) ATTRIBUTION
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              WHY DID SKYGUARD AI FLAG THIS READING?
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-space-950 border border-cyan-500/30 text-cyan-300 font-mono text-xs">
              SHAP / LIME INSPIRED ATTRIBUTION
            </span>
          </div>
        </div>

        {/* Root Cause & Diagnostic Summary Banner */}
        <div className={`mt-6 p-4 rounded-xl border ${
          isAnomaly
            ? 'bg-red-950/40 border-red-500/40'
            : 'bg-emerald-950/40 border-emerald-500/40'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 font-mono">
            <div>
              <div className="text-[11px] text-slate-400 uppercase tracking-wider">
                DIAGNOSTIC CLASSIFICATION
              </div>
              <div className={`text-base sm:text-lg font-bold ${isAnomaly ? 'text-red-300' : 'text-emerald-300'}`}>
                {rootCause}
              </div>
            </div>
            <div className="text-xs text-slate-300 max-w-xl font-mono">
              {detailedExplanation}
            </div>
          </div>
        </div>

        {/* Feature Importance Bars */}
        <div className="mt-8 space-y-5 font-mono">
          <div className="flex items-center justify-between text-xs text-slate-400 pb-1 border-b border-slate-800">
            <span>ATMOSPHERIC OBSERVATION FEATURE</span>
            <span>FEATURE IMPORTANCE WEIGHT</span>
          </div>

          {features.map((feat) => (
            <div key={feat.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-slate-200 font-semibold">{feat.name}</span>
                <span className={`font-bold ${feat.textColor}`}>{feat.pct}%</span>
              </div>

              {/* Progress Bar Container */}
              <div className="w-full h-3 bg-space-950 rounded-full overflow-hidden border border-slate-800 p-0.5">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${feat.color} transition-all duration-700 ease-out`}
                  style={{ width: `${Math.max(2, Math.min(100, feat.pct))}%` }}
                />
              </div>

              <div className="text-[11px] text-slate-400">
                {feat.desc}
              </div>
            </div>
          ))}
        </div>

        {/* Scientific Integrity Note */}
        <div className="mt-8 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>
              Illustrative feature attribution calculated via standardized local loss derivatives. Production deployment couples with TreeSHAP & KernelExplainer on Python backend.
            </span>
          </div>

          <div className="px-2.5 py-1 rounded bg-space-950 border border-slate-800 text-slate-400 text-[10px] whitespace-nowrap">
            DEMO / SIMULATED XAI VALUES
          </div>
        </div>
      </div>
    </section>
  );
}
