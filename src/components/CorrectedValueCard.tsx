import React from 'react';
import { CheckCircle2, ArrowRight, ShieldCheck, Sparkles, RefreshCcw } from 'lucide-react';
import { AnomalyDetectionResult } from '../types';

interface CorrectedValueProps {
  detectionResult: AnomalyDetectionResult;
  onApplyCorrection?: () => void;
}

export function CorrectedValueCard({ detectionResult, onApplyCorrection }: CorrectedValueProps) {
  const { isAnomaly, observed, corrected, confidence } = detectionResult;

  const tempDiff = Math.abs(observed.temperature - corrected.temperature);
  const pressDiff = Math.abs(observed.pressure - corrected.pressure);
  const humDiff = Math.abs(observed.humidity - corrected.humidity);

  return (
    <div className={`p-6 rounded-2xl border transition-all ${
      isAnomaly
        ? 'bg-space-900/90 border-cyan-500/40 shadow-cyan-glow'
        : 'bg-space-900/50 border-slate-800'
    }`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
              AI ESTIMATED & CORRECTED VALUES
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40">
              {isAnomaly ? 'CORRECTED / IMPUTED' : 'VERIFIED CONSISTENT'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Physics-constrained multivariate imputation (Clausius-Clapeyron & spatial neighbor weighting)
          </p>
        </div>

        <div className="text-right">
          <div className="text-[10px] font-mono text-slate-400">IMPUTATION CONFIDENCE</div>
          <div className="text-lg font-bold font-mono text-emerald-400">
            {(confidence * 100).toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-5 font-mono">
        {/* Temperature Comparison */}
        <div className="p-3.5 rounded-xl bg-space-950/70 border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2">
            TEMPERATURE
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400">Observed</div>
              <div className={`text-xl font-bold ${tempDiff > 4 ? 'text-red-400 line-through' : 'text-white'}`}>
                {observed.temperature.toFixed(1)} °C
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-cyan-400" />

            <div className="text-right">
              <div className="text-[11px] text-cyan-300">AI Estimated</div>
              <div className="text-xl font-bold text-emerald-400">
                {corrected.temperature.toFixed(1)} °C
              </div>
            </div>
          </div>
          {tempDiff > 1 && (
            <div className="text-[10px] text-amber-400 mt-2 pt-1.5 border-t border-slate-800">
              Δ Residual: {(observed.temperature - corrected.temperature).toFixed(1)} °C
            </div>
          )}
        </div>

        {/* Pressure Comparison */}
        <div className="p-3.5 rounded-xl bg-space-950/70 border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2">
            BAROMETRIC PRESSURE
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400">Observed</div>
              <div className={`text-xl font-bold ${pressDiff > 5 ? 'text-red-400 line-through' : 'text-white'}`}>
                {observed.pressure.toFixed(1)} hPa
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-cyan-400" />

            <div className="text-right">
              <div className="text-[11px] text-cyan-300">AI Estimated</div>
              <div className="text-xl font-bold text-emerald-400">
                {corrected.pressure.toFixed(1)} hPa
              </div>
            </div>
          </div>
          {pressDiff > 1 && (
            <div className="text-[10px] text-amber-400 mt-2 pt-1.5 border-t border-slate-800">
              Δ Residual: {(observed.pressure - corrected.pressure).toFixed(1)} hPa
            </div>
          )}
        </div>

        {/* Humidity Comparison */}
        <div className="p-3.5 rounded-xl bg-space-950/70 border border-slate-800">
          <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2">
            RELATIVE HUMIDITY
          </div>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-400">Observed</div>
              <div className={`text-xl font-bold ${humDiff > 10 ? 'text-red-400 line-through' : 'text-white'}`}>
                {observed.humidity} %
              </div>
            </div>

            <ArrowRight className="w-4 h-4 text-cyan-400" />

            <div className="text-right">
              <div className="text-[11px] text-cyan-300">AI Estimated</div>
              <div className="text-xl font-bold text-emerald-400">
                {corrected.humidity} %
              </div>
            </div>
          </div>
          {humDiff > 2 && (
            <div className="text-[10px] text-amber-400 mt-2 pt-1.5 border-t border-slate-800">
              Δ Residual: {observed.humidity - corrected.humidity} %
            </div>
          )}
        </div>
      </div>

      {/* Physical Consistency & Disclaimer Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800 text-[11px] font-mono">
        <div className="flex items-center gap-2 text-cyan-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Physical Law Bounds Verified • Thermodynamic Consistency Passed</span>
        </div>

        <div className="px-2.5 py-1 rounded bg-space-950 border border-slate-800 text-slate-400 text-[10px]">
          DEMO / SIMULATED AI ESTIMATE
        </div>
      </div>
    </div>
  );
}
