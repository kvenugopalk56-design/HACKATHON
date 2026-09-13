import React, { useState } from 'react';
import { 
  Radio, CheckSquare, Sparkles, Clock, Network, AlertOctagon, 
  Brain, Zap, ShieldCheck, Wrench, ArrowDown, ArrowRight, CheckCircle2 
} from 'lucide-react';

export function AIArchitecture() {
  const [activeStep, setActiveStep] = useState<number>(0);

  const steps = [
    {
      title: 'AWS SENSOR STREAM',
      icon: Radio,
      desc: 'High-frequency 1.0Hz telemetry acquisition from PT100 RTD, piezoresistive barometer, and capacitive hygrometer via MQTT / Modbus.',
      details: 'Ingests raw analog millivolt & digital I2C/SPI frames with hardware timestamping, battery voltage telemetry, and signal RSSI.'
    },
    {
      title: 'DATA VALIDATION',
      icon: CheckSquare,
      desc: 'WMO boundary checking, null-imputation filters, and physical sanity clamps (-80°C to +70°C, 800-1100 hPa, 0-100% RH).',
      details: 'Screens for transmission parity errors, packet dropouts, and ADC clipping before downstream feature feeding.'
    },
    {
      title: 'FEATURE ENGINEERING',
      icon: Sparkles,
      desc: 'Computes Magnus-Tetens dew point, vapor pressure deficit (VPD), potential temperature, and rolling rate-of-change derivatives (dT/dt, dP/dt).',
      details: 'Transforms raw scalar observations into a 24-dimensional meteorological feature vector capturing physical thermodynamics.'
    },
    {
      title: 'TEMPORAL ANALYSIS',
      icon: Clock,
      desc: 'Learned diurnal solar radiation cycles and synoptic barometric wave decomposition using time-aware GRU/LSTM recurrent kernels.',
      details: 'Maintains hidden state memory across 48 observation steps to evaluate whether current values match expected solar curves.'
    },
    {
      title: 'MULTIVARIATE ANALYSIS',
      icon: Network,
      desc: 'Learned 3D atmospheric manifold mapping evaluating Clausius-Clapeyron thermodynamic coupling and regional spatial kriging neighbors.',
      details: 'Calculates continuous Mahalanobis distance in joint (T, P, RH) space to detect desynchronized multi-sensor drift.'
    },
    {
      title: 'ANOMALY DETECTION',
      icon: AlertOctagon,
      desc: 'Ensemble inference combining Isolation Forest, Autoencoder reconstruction error, and extreme value theory (EVT).',
      details: 'Outputs a continuous anomaly energy score (0–100%) and categorizes severity: NORMAL, LOW, MEDIUM, HIGH, CRITICAL.'
    },
    {
      title: 'EXPLAINABLE AI',
      icon: Brain,
      desc: 'Local loss gradient decomposition generating SHAP/LIME-inspired feature attribution weights.',
      details: 'Dissects the anomaly into exact percentage contributions: temperature deviation, temporal rate, psychrometric coupling, and spatial deviation.'
    },
    {
      title: 'ROOT-CAUSE CLASSIFICATION',
      icon: Zap,
      desc: 'Multi-class diagnostic classifier distinguishing hardware faults from genuine severe meteorological events.',
      details: 'Differentiates sensor overheat, transducer vacuum loss, ADC freeze, and calibration drift from genuine squalls or tornadoes.'
    },
    {
      title: 'CORRECTED DATA',
      icon: ShieldCheck,
      desc: 'Physics-constrained Bayesian imputation estimating true atmospheric parameters with 95% confidence intervals.',
      details: 'Reconstructs valid observations using surrounding healthy AWS nodes and diurnal climatology to prevent data loss in weather models.'
    },
    {
      title: 'PREDICTIVE MAINTENANCE',
      icon: Wrench,
      desc: 'Prognostic degradation tracking (EKF) estimating remaining sensor life, drift rate, and automated technician dispatch ticketing.',
      details: 'Generates automated maintenance work orders with parts recommendations before permanent sensor failure occurs.'
    }
  ];

  return (
    <section id="architecture" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                END-TO-END DATA ENGINEERING PIPELINE
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              AI DETECTION & RESILIENCE ARCHITECTURE
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              From raw sensor transducer acquisition to automated explainability and predictive maintenance
            </p>
          </div>

          <span className="px-3 py-1 rounded-full bg-space-950 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
            10-STAGE AUTONOMOUS PIPELINE
          </span>
        </div>

        {/* Pipeline Flow Visualization */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 my-8">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isSelected = activeStep === idx;

            return (
              <div
                key={step.title}
                onClick={() => setActiveStep(idx)}
                className={`p-4 rounded-2xl border font-mono cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-cyan-950/70 border-cyan-400 shadow-cyan-glow scale-[1.02]'
                    : 'bg-space-950/60 border-slate-800/90 hover:border-cyan-500/40 hover:bg-space-900/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] text-cyan-400 font-bold px-2 py-0.5 rounded bg-space-900 border border-cyan-500/30">
                      STEP {idx + 1}
                    </span>
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-cyan-300 animate-pulse' : 'text-slate-400'}`} />
                  </div>

                  <h3 className="text-xs font-bold text-white tracking-wider mb-1.5">
                    {step.title}
                  </h3>

                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>

                <div className="mt-4 pt-2 border-t border-slate-900 text-[10px] text-cyan-400 flex items-center justify-between">
                  <span>Inspect stage</span>
                  <ArrowRight className="w-3 h-3" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Stage Deep Dive Card */}
        <div className="p-6 rounded-2xl bg-space-950/90 border border-cyan-500/30 font-mono">
          <div className="flex items-center gap-3 text-cyan-300 mb-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-xs font-bold uppercase tracking-wider">
              DEEP DIVE: STEP {activeStep + 1} — {steps[activeStep].title}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 text-xs">
            <div>
              <div className="text-[10px] text-slate-500 uppercase">STAGE OVERVIEW</div>
              <p className="text-slate-200 mt-1 leading-relaxed">
                {steps[activeStep].desc}
              </p>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 uppercase">OPERATIONAL SPECIFICATION</div>
              <p className="text-slate-300 mt-1 leading-relaxed">
                {steps[activeStep].details}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
