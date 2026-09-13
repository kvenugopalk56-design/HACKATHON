import React, { useState } from 'react';
import { 
  Zap, AlertOctagon, CheckCircle2, Sliders, Play, RotateCcw, 
  Cpu, Radio, FileQuestion, Wrench, ShieldCheck, Flame, Wind, Droplets
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { AnomalyDetectionResult, AnomalySeverity } from '../types';
import { CorrectedValueCard } from './CorrectedValueCard';

interface AnomalySimulatorProps {
  currentValues: {
    temperature: number;
    pressure: number;
    humidity: number;
  };
  detectionResult: AnomalyDetectionResult;
  onUpdateValues: (values: { temperature: number; pressure: number; humidity: number }) => void;
  onInjectPreset: (preset: 'extreme_heat' | 'barometric_plunge' | 'sensor_freeze' | 'drift' | 'nominal') => void;
  audioEnabled?: boolean;
}

export function AnomalySimulator({
  currentValues,
  detectionResult,
  onUpdateValues,
  onInjectPreset,
  audioEnabled
}: AnomalySimulatorProps) {
  const [pipelineStep, setPipelineStep] = useState<number>(7); // all 7 active by default
  const [isInjecting, setIsInjecting] = useState<boolean>(false);

  const pipelineStages = [
    { num: 1, label: 'Sensor Stream', icon: Radio, desc: 'Real-time ADC telemetry acquisition' },
    { num: 2, label: 'AI Analysis', icon: Cpu, desc: 'Ensemble feature space validation' },
    { num: 3, label: 'Detection', icon: AlertOctagon, desc: 'Multivariate anomaly score calculation' },
    { num: 4, label: 'Explainability', icon: FileQuestion, desc: 'SHAP-inspired feature attribution' },
    { num: 5, label: 'Classification', icon: Zap, desc: 'Root-cause diagnostic classification' },
    { num: 6, label: 'Corrected Value', icon: ShieldCheck, desc: 'Physical interpolation & imputation' },
    { num: 7, label: 'Maintenance Rec.', icon: Wrench, desc: 'Automated predictive work-order dispatch' }
  ];

  const handleInjectAnomaly = () => {
    setIsInjecting(true);
    // Animate through pipeline
    setPipelineStep(1);

    const stepDuration = 350;
    for (let step = 2; step <= 7; step++) {
      setTimeout(() => {
        setPipelineStep(step);
        if (step === 7) {
          setIsInjecting(false);
          if (audioEnabled) {
            try {
              const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.type = 'sawtooth';
              osc.frequency.setValueAtTime(440, audioCtx.currentTime);
              osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.2);
              gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.start();
              osc.stop(audioCtx.currentTime + 0.3);
            } catch (e) {
              // audio context fallback
            }
          }
        }
      }, (step - 1) * stepDuration);
    }

    onInjectPreset('extreme_heat');
  };

  const handleResetToNominal = () => {
    onInjectPreset('nominal');
    setPipelineStep(7);
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#00f0ff', '#10b981', '#38bdf8']
    });
  };

  const getSeverityBadgeClass = (sev: AnomalySeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-red-950 text-red-300 border-red-500/50 shadow-red-glow animate-pulse';
      case 'HIGH':
        return 'bg-amber-950 text-amber-300 border-amber-500/50 shadow-amber-glow';
      case 'MEDIUM':
        return 'bg-yellow-950 text-yellow-300 border-yellow-500/40';
      case 'LOW':
        return 'bg-blue-950 text-blue-300 border-blue-500/40';
      default:
        return 'bg-emerald-950 text-emerald-300 border-emerald-500/40';
    }
  };

  return (
    <section id="anomaly-lab" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold font-mono text-white tracking-wide">
              INTERACTIVE REAL-TIME ANOMALY DETECTION ENGINE
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-950 text-red-300 border border-red-500/40">
              SIMULATION LAB
            </span>
          </div>
          <p className="text-sm text-slate-400 font-mono mt-1">
            Manipulate sensor parameters or inject extreme fault signatures to test detection and explainability in real time
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleInjectAnomaly}
            disabled={isInjecting}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white font-mono font-bold text-sm tracking-wider shadow-red-glow hover:opacity-95 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2.5 disabled:opacity-50"
          >
            <Zap className="w-4 h-4 fill-current animate-bounce" />
            [ INJECT ANOMALY ]
          </button>

          <button
            onClick={handleResetToNominal}
            className="px-4 py-3 rounded-xl bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 font-mono text-xs transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Nominal
          </button>
        </div>
      </div>

      {/* 7-Stage Visual Pipeline */}
      <div className="mb-10 p-5 rounded-2xl glass-panel border border-cyan-500/20">
        <div className="text-xs font-mono text-slate-400 mb-4 flex items-center justify-between">
          <span className="text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            AUTONOMOUS DETECTION & RESTORATION PIPELINE
          </span>
          <span className="text-[11px] text-slate-400">
            {isInjecting ? `STREAMING STEP ${pipelineStep} / 7...` : 'PIPELINE SYNCHRONIZED'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {pipelineStages.map((stg) => {
            const Icon = stg.icon;
            const isActive = pipelineStep >= stg.num;
            const isCurrent = pipelineStep === stg.num;

            return (
              <div
                key={stg.num}
                className={`p-3 rounded-xl border font-mono transition-all text-center relative ${
                  isCurrent
                    ? 'bg-cyan-500/20 border-cyan-400 shadow-cyan-glow scale-105 z-10'
                    : isActive
                    ? 'bg-space-900/80 border-cyan-500/40 text-cyan-200'
                    : 'bg-space-950/50 border-slate-800 text-slate-600 opacity-60'
                }`}
              >
                <div className="flex justify-center mb-1.5">
                  <Icon className={`w-5 h-5 ${isCurrent ? 'text-cyan-300 animate-pulse' : isActive ? 'text-cyan-400' : 'text-slate-600'}`} />
                </div>
                <div className="text-[11px] font-bold tracking-tight">
                  {stg.num}. {stg.label}
                </div>
                <div className="text-[9px] text-slate-400 mt-1 line-clamp-2">
                  {stg.desc}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Workbench Layout: Sliders on Left, Detection HUD on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-8">
        {/* LEFT: Interactive Sliders & Presets (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl glass-panel border border-cyan-500/20">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <span className="font-mono text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                TELEMETRY PARAMETER CONTROLS
              </span>
              <span className="text-[10px] font-mono text-slate-400">AWS-047 SENSORS</span>
            </div>

            <div className="space-y-6 mt-5 font-mono">
              {/* Temperature Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-rose-400" /> Temperature
                  </span>
                  <span className={`text-sm font-bold ${currentValues.temperature > 45 ? 'text-red-400' : 'text-cyan-300'}`}>
                    {currentValues.temperature.toFixed(1)} °C
                  </span>
                </div>
                <input
                  type="range"
                  min="-20"
                  max="70"
                  step="0.5"
                  value={currentValues.temperature}
                  onChange={(e) => onUpdateValues({
                    ...currentValues,
                    temperature: parseFloat(e.target.value)
                  })}
                  className="w-full h-2 bg-space-950 rounded-lg appearance-none cursor-pointer border border-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>-20°C (Polar)</span>
                  <span className="text-emerald-400">28.6°C (Nominal)</span>
                  <span>70°C (Extreme)</span>
                </div>
              </div>

              {/* Barometric Pressure Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-sky-400" /> Barometric Pressure
                  </span>
                  <span className={`text-sm font-bold ${currentValues.pressure < 970 ? 'text-red-400' : 'text-cyan-300'}`}>
                    {currentValues.pressure.toFixed(1)} hPa
                  </span>
                </div>
                <input
                  type="range"
                  min="850"
                  max="1100"
                  step="0.5"
                  value={currentValues.pressure}
                  onChange={(e) => onUpdateValues({
                    ...currentValues,
                    pressure: parseFloat(e.target.value)
                  })}
                  className="w-full h-2 bg-space-950 rounded-lg appearance-none cursor-pointer border border-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>850 hPa (High Alpine)</span>
                  <span className="text-emerald-400">1012.4 hPa</span>
                  <span>1100 hPa</span>
                </div>
              </div>

              {/* Relative Humidity Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-cyan-400" /> Relative Humidity
                  </span>
                  <span className="text-sm font-bold text-cyan-300">
                    {currentValues.humidity} %
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={currentValues.humidity}
                  onChange={(e) => onUpdateValues({
                    ...currentValues,
                    humidity: parseInt(e.target.value, 10)
                  })}
                  className="w-full h-2 bg-space-950 rounded-lg appearance-none cursor-pointer border border-slate-800"
                />
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>0% (Bone Dry)</span>
                  <span className="text-emerald-400">72% (Nominal)</span>
                  <span>100% (Saturated)</span>
                </div>
              </div>
            </div>

            {/* Quick Injection Presets */}
            <div className="mt-6 pt-5 border-t border-slate-800">
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-3">
                FAULT SIGNATURE PRESETS:
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <button
                  onClick={() => onInjectPreset('extreme_heat')}
                  className="p-2 rounded-lg bg-space-900 border border-slate-800 hover:border-red-500/50 hover:text-red-300 text-left text-slate-300 transition-colors"
                >
                  <div className="font-bold text-red-400">55°C Heat Spike</div>
                  <div className="text-[9px] text-slate-500">RTD Sensor Overheat</div>
                </button>

                <button
                  onClick={() => onInjectPreset('barometric_plunge')}
                  className="p-2 rounded-lg bg-space-900 border border-slate-800 hover:border-amber-500/50 hover:text-amber-300 text-left text-slate-300 transition-colors"
                >
                  <div className="font-bold text-amber-400">963 hPa Drop</div>
                  <div className="text-[9px] text-slate-500">Transducer Vent Block</div>
                </button>

                <button
                  onClick={() => onInjectPreset('sensor_freeze')}
                  className="p-2 rounded-lg bg-space-900 border border-slate-800 hover:border-sky-500/50 hover:text-sky-300 text-left text-slate-300 transition-colors"
                >
                  <div className="font-bold text-sky-400">Frozen ADC Buffer</div>
                  <div className="text-[9px] text-slate-500">Microcontroller Lock</div>
                </button>

                <button
                  onClick={() => onInjectPreset('drift')}
                  className="p-2 rounded-lg bg-space-900 border border-slate-800 hover:border-violet-500/50 hover:text-violet-300 text-left text-slate-300 transition-colors"
                >
                  <div className="font-bold text-violet-400">Calibration Drift</div>
                  <div className="text-[9px] text-slate-500">Gradual Sensor Shift</div>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Live AI Detection Verdict (7 cols) */}
        <div className="lg:col-span-7">
          <div className={`p-6 sm:p-8 rounded-2xl border transition-all h-full flex flex-col justify-between ${
            detectionResult.isAnomaly
              ? 'glass-panel-danger border-red-500/50 shadow-red-glow'
              : 'glass-panel border-emerald-500/30 shadow-green-glow'
          }`}>
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${
                    detectionResult.isAnomaly ? 'bg-red-500 animate-ping' : 'bg-emerald-400'
                  }`} />
                  <span className="text-xs font-mono font-bold tracking-wider text-slate-200 uppercase">
                    AI INFERENCE VERDICT
                  </span>
                </div>

                <div className={`px-3 py-1 rounded-full text-xs font-mono font-extrabold border ${getSeverityBadgeClass(detectionResult.severity)}`}>
                  {detectionResult.isAnomaly ? `SEVERITY: ${detectionResult.severity}` : 'STATUS: NORMAL'}
                </div>
              </div>

              {/* Huge Headline as requested in prompt */}
              <div className="my-6">
                <h3 className={`text-2xl sm:text-4xl font-extrabold font-mono tracking-tight ${
                  detectionResult.isAnomaly ? 'text-red-400 glow-text-red' : 'text-emerald-400 glow-text-emerald'
                }`}>
                  {detectionResult.isAnomaly ? '# ANOMALY DETECTED' : '# OBSERVATION NOMINAL'}
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-6 font-mono">
                  <div className="p-3 rounded-xl bg-space-950/80 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">CALCULATED ANOMALY SCORE</div>
                    <div className={`text-2xl font-bold mt-1 ${
                      detectionResult.anomalyScore > 65 ? 'text-red-400' :
                      detectionResult.anomalyScore > 40 ? 'text-amber-400' : 'text-emerald-400'
                    }`}>
                      {detectionResult.anomalyScore}%
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-space-950/80 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">MODEL CONFIDENCE</div>
                    <div className="text-2xl font-bold text-white mt-1">
                      {(detectionResult.confidence * 100).toFixed(1)}%
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-space-950/80 border border-slate-800 col-span-2 sm:col-span-1">
                    <div className="text-[10px] text-slate-400 uppercase">CLASSIFIED TYPE</div>
                    <div className="text-sm font-bold text-cyan-300 mt-1 uppercase">
                      {detectionResult.anomalyType.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                {/* Root Cause & Explanation */}
                <div className="space-y-3 font-mono text-sm">
                  <div className="p-3.5 rounded-xl bg-space-950/60 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">ROOT CAUSE</div>
                    <div className="text-slate-100 font-bold mt-0.5">
                      {detectionResult.rootCause}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-space-950/60 border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider">EXPLANATION</div>
                    <div className="text-slate-300 text-xs mt-0.5 leading-relaxed">
                      {detectionResult.detailedExplanation}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-space-950/60 border border-slate-800">
                    <div className="text-[10px] text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5" /> RECOMMENDED ACTION
                    </div>
                    <div className="text-slate-200 text-xs mt-0.5 font-semibold">
                      {detectionResult.maintenanceRecommendation}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 text-[10px] font-mono text-slate-500 flex items-center justify-between">
              <span>MODEL INFERENCE: Ensemble [Isolation Forest + GRU Autoencoder]</span>
              <span>EVALUATION: Dynamic Continuous Score</span>
            </div>
          </div>
        </div>
      </div>

      {/* Corrected Value Card */}
      <CorrectedValueCard
        detectionResult={detectionResult}
        onApplyCorrection={handleResetToNominal}
      />
    </section>
  );
}
