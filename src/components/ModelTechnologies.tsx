import React, { useState } from 'react';
import { Cpu, CheckCircle2, Layers, Zap, Info, ArrowRight } from 'lucide-react';
import { ModelSpecification } from '../types';

export function ModelTechnologies() {
  const [selectedModelId, setSelectedModelId] = useState<string>('ensemble');

  const models: ModelSpecification[] = [
    {
      id: 'ensemble',
      name: 'Ensemble Detection (Primary)',
      architecture: 'Weighted Stacking: Isolation Forest + GRU Autoencoder',
      role: 'Production Real-Time Classifier',
      inferenceLatency: '14.2 ms',
      memoryFootprint: '4.8 MB',
      edgeDeployable: true,
      description: 'Combines tree-based spatial partitioning with deep temporal sequence reconstruction error, maximizing both rate-of-change and boundary detection.',
      strengths: ['Robust against multimodal distributions', 'Balances false positives with rapid spike detection', 'Integrates physics constraints'],
      status: 'Evaluated Candidate'
    },
    {
      id: 'isolation_forest',
      name: 'Isolation Forest',
      architecture: 'Recursive Random Space Partitioning Trees',
      role: 'Unsupervised Outlier Isolation',
      inferenceLatency: '3.1 ms',
      memoryFootprint: '820 KB',
      edgeDeployable: true,
      description: 'Isolates observations by randomly selecting a feature and randomly splitting value. Outliers require significantly fewer splits to isolate.',
      strengths: ['Extremely low memory footprint', 'Sub-millisecond inference capability', 'No parametric distribution assumptions'],
      status: 'Edge Embedded'
    },
    {
      id: 'autoencoder',
      name: 'Deep Autoencoder',
      architecture: 'Multilayer Bottleneck Neural Network (PyTorch / ONNX)',
      role: 'Reconstruction Error Manifold Learning',
      inferenceLatency: '8.4 ms',
      memoryFootprint: '2.4 MB',
      edgeDeployable: true,
      description: 'Compresses multivariate atmospheric readings through a low-dimensional bottleneck. Abnormal cross-sensor relationships fail reconstruction.',
      strengths: ['Captures complex non-linear thermodynamics', 'Provides continuous reconstruction error vectors', 'Ideal for sensor drift detection'],
      status: 'Evaluated Candidate'
    },
    {
      id: 'lstm_gru',
      name: 'LSTM / GRU Recurrent Network',
      architecture: 'Gated Recurrent Unit with Temporal Attention',
      role: 'Sequential Time-Series Forecasting',
      inferenceLatency: '18.6 ms',
      memoryFootprint: '6.2 MB',
      edgeDeployable: true,
      description: 'Models diurnal temperature oscillations and barometric synoptic waves over 48-step rolling history windows.',
      strengths: ['Captures temporal inertia & lag effects', 'Identifies frozen sensor ADC buffers', 'Predicts expected range envelope'],
      status: 'Evaluated Candidate'
    },
    {
      id: 'one_class_svm',
      name: 'One-Class SVM',
      architecture: 'Support Vector Boundary Estimation (RBF Kernel)',
      role: 'High-Dimensional Boundary Classification',
      inferenceLatency: '9.2 ms',
      memoryFootprint: '1.9 MB',
      edgeDeployable: false,
      description: 'Learns a decision hypersphere enclosing normal training points in transformed kernel space, classifying points outside as anomalies.',
      strengths: ['Strict mathematical envelope boundaries', 'Effective with clear positive baseline datasets', 'Reliable in clean reference environments'],
      status: 'Cloud Baseline'
    },
    {
      id: 'random_forest',
      name: 'Random Forest Classifier',
      architecture: 'Ensemble of 100 Decision Trees with Gini Impurity',
      role: 'Supervised Fault Mode Classification',
      inferenceLatency: '4.5 ms',
      memoryFootprint: '3.1 MB',
      edgeDeployable: true,
      description: 'Classifies detected anomalies into distinct physical failure modes (RTD overheat, transducer vacuum, calibration bias, or storm).',
      strengths: ['High interpretability via feature importance', 'Resistant to overfitting', 'Fast parallel tree execution'],
      status: 'Evaluated Candidate'
    },
    {
      id: 'xgboost',
      name: 'XGBoost / LightGBM',
      architecture: 'Gradient Boosted Decision Trees (GBDT)',
      role: 'High-Precision Residual Estimator',
      inferenceLatency: '5.8 ms',
      memoryFootprint: '2.8 MB',
      edgeDeployable: true,
      description: 'Sequential gradient boosting iteratively correcting residuals, delivering exceptional classification accuracy on tabular telemetry.',
      strengths: ['State-of-the-art tabular accuracy', 'Handles sparse and missing values natively', 'Compact quantized model binaries'],
      status: 'Evaluated Candidate'
    }
  ];

  const selectedModel = models.find(m => m.id === selectedModelId) || models[0];

  return (
    <section id="models" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                MACHINE LEARNING ALGORITHMS
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              CANDIDATE MODEL ARCHITECTURES
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Comparative benchmark of unsupervised, semi-supervised, and sequence models for AWS deployment
            </p>
          </div>

          <div className="px-2.5 py-1 rounded bg-space-950 border border-slate-800 text-slate-400 text-[10px] font-mono">
            BENCHMARK CANDIDATES
          </div>
        </div>

        {/* Model Tabs Bar */}
        <div className="flex flex-wrap gap-2 my-6">
          {models.map(m => (
            <button
              key={m.id}
              onClick={() => setSelectedModelId(m.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-mono transition-all flex items-center gap-2 ${
                selectedModelId === m.id
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-cyan-glow'
                  : 'bg-space-950/80 text-slate-400 hover:text-cyan-300 border border-slate-800'
              }`}
            >
              <span>{m.name}</span>
            </button>
          ))}
        </div>

        {/* Selected Model Card Deep Dive */}
        <div className="p-6 sm:p-8 rounded-2xl bg-space-950/90 border border-cyan-500/30 font-mono">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                {selectedModel.role}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                {selectedModel.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Architecture: {selectedModel.architecture}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                {selectedModel.status}
              </span>
            </div>
          </div>

          {/* Metrics Trio */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-6">
            <div className="p-4 rounded-xl bg-space-900/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase">INFERENCE LATENCY</div>
              <div className="text-2xl font-bold text-cyan-300 mt-1">
                {selectedModel.inferenceLatency}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Arm Cortex-M55 / ESP32-S3 benchmark</div>
            </div>

            <div className="p-4 rounded-xl bg-space-900/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase">MEMORY FOOTPRINT</div>
              <div className="text-2xl font-bold text-emerald-400 mt-1">
                {selectedModel.memoryFootprint}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Quantized INT8 binary size</div>
            </div>

            <div className="p-4 rounded-xl bg-space-900/80 border border-slate-800">
              <div className="text-[10px] text-slate-400 uppercase">EDGE DEPLOYABLE</div>
              <div className={`text-2xl font-bold mt-1 ${selectedModel.edgeDeployable ? 'text-emerald-400' : 'text-amber-400'}`}>
                {selectedModel.edgeDeployable ? 'YES (Microcontroller)' : 'CLOUD ONLY'}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">Embedded TinyML runtime compatible</div>
            </div>
          </div>

          {/* Description & Key Advantages */}
          <div className="space-y-4 text-xs">
            <div>
              <div className="text-[10px] text-slate-400 uppercase mb-1">FUNCTIONAL MECHANICS</div>
              <p className="text-slate-200 leading-relaxed">
                {selectedModel.description}
              </p>
            </div>

            <div>
              <div className="text-[10px] text-cyan-400 uppercase mb-2">KEY OPERATIONAL STRENGTHS</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {selectedModel.strengths.map((str, i) => (
                  <div key={i} className="p-3 rounded-lg bg-space-900/50 border border-slate-800 text-slate-300 flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{str}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer Note */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-500">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-cyan-400" />
            <span>Candidate models are evaluated during offline benchmarking. Demonstrates architecture options before final weights deployment.</span>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded bg-space-950 border border-slate-800 text-slate-400">
            DEMO / BENCHMARK CANDIDATES
          </span>
        </div>
      </div>
    </section>
  );
}
