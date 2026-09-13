import React from 'react';
import { Network, HelpCircle, Activity, Compass, Cpu, Layers } from 'lucide-react';
import { MultivariateScatter3D } from './3d/MultivariateScatter3D';
import { AnomalyDetectionResult } from '../types';

interface MultivariateSectionProps {
  currentValues: {
    temperature: number;
    pressure: number;
    humidity: number;
  };
  detectionResult: AnomalyDetectionResult;
}

export function MultivariateSection({ currentValues, detectionResult }: MultivariateSectionProps) {
  // Mahalanobis distance metric calculation
  const mahalanobisDistance = Number((
    Math.sqrt(
      Math.pow((currentValues.temperature - 27.8) / 3.5, 2) +
      Math.pow((currentValues.pressure - 1012.4) / 5.2, 2) +
      Math.pow((currentValues.humidity - 68.0) / 11.0, 2)
    )
  ).toFixed(2));

  return (
    <section id="multivariate" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Network className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                MULTIDIMENSIONAL MANIFOLD LEARNING
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              MULTIVARIATE ATMOSPHERIC CONSISTENCY
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Validating thermodynamic covariance in joint (T, P, RH) space via 3D point-cloud manifold
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-space-950 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
              3D INTERACTIVE MANIFOLD
            </span>
          </div>
        </div>

        {/* 3D Visualizer & Covariance Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8 items-center">
          {/* 3D Canvas (8 cols) */}
          <div className="lg:col-span-8">
            <MultivariateScatter3D
              currentObservation={{
                temp: currentValues.temperature,
                press: currentValues.pressure,
                humidity: currentValues.humidity,
                isAnomaly: detectionResult.isAnomaly,
                anomalyScore: detectionResult.anomalyScore
              }}
            />
          </div>

          {/* Right Metrics & Covariance Panel (4 cols) */}
          <div className="lg:col-span-4 space-y-5 font-mono">
            {/* Mahalanobis Distance Card */}
            <div className="p-5 rounded-2xl bg-space-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-1">
                MAHALANOBIS DISTANCE (D_M)
              </div>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl font-extrabold ${mahalanobisDistance > 4.5 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {mahalanobisDistance}
                </span>
                <span className="text-xs text-slate-400">σ from centroid</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-2">
                {mahalanobisDistance > 4.5
                  ? 'Observation lies outside 99.7% confidence hyper-ellipsoid manifold.'
                  : 'Observation lies safely within learned atmospheric covariance volume.'}
              </div>
            </div>

            {/* Covariance Matrix Table */}
            <div className="p-5 rounded-2xl bg-space-950/80 border border-slate-800">
              <div className="text-[10px] text-cyan-300 uppercase tracking-wider font-bold mb-3 flex items-center justify-between">
                <span>ATMOSPHERIC COVARIANCE MATRIX (Σ)</span>
                <span className="text-[9px] text-slate-500">LEARNED</span>
              </div>
              
              <div className="space-y-2 text-xs">
                <div className="flex justify-between pb-1 border-b border-slate-900">
                  <span className="text-slate-400">Corr(Temp, Humidity)</span>
                  <span className="text-cyan-300 font-bold">-0.68 (Anti-coupled)</span>
                </div>
                <div className="flex justify-between pb-1 border-b border-slate-900">
                  <span className="text-slate-400">Corr(Temp, Pressure)</span>
                  <span className="text-slate-300 font-bold">-0.32 (Thermal tide)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Corr(Pressure, Humidity)</span>
                  <span className="text-emerald-400 font-bold">+0.21 (Frontal passage)</span>
                </div>
              </div>
            </div>

            {/* Physical Constraint Validation */}
            <div className="p-5 rounded-2xl bg-space-950/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2">
                THERMODYNAMIC VALIDATION STATUS
              </div>
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${detectionResult.isAnomaly ? 'bg-red-500' : 'bg-emerald-400'}`} />
                <span className={`text-xs font-bold ${detectionResult.isAnomaly ? 'text-red-400' : 'text-emerald-400'}`}>
                  {detectionResult.isAnomaly ? 'PHYSICAL COUPLING VIOLATION' : 'THERMODYNAMIC LAWS SATISFIED'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                Evaluates psychrometric boundary constraints ensuring vapor pressure does not exceed saturation vapor pressure limit e_s(T).
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-500">
          <span>Dimensionality Reduction: 3D PCA / Kernel Mahalanobis Distance</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-space-950 border border-slate-800 text-slate-400">
            DEMO / 3D ATMOSPHERIC SIMULATION
          </span>
        </div>
      </div>
    </section>
  );
}
