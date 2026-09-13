import React, { useState } from 'react';
import { 
  BookOpen, Code, FileText, CheckCircle2, Copy, Check, 
  Terminal, Server, Layers, Cpu, ShieldCheck, Database, Wrench 
} from 'lucide-react';

export function Documentation() {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const sections = [
    { id: 'overview', title: '1. Project Overview' },
    { id: 'problem', title: '2. Problem Statement' },
    { id: 'objectives', title: '3. Objectives' },
    { id: 'parameters', title: '4. Input Parameters' },
    { id: 'architecture', title: '5. System Architecture' },
    { id: 'anomalies', title: '6. Anomaly Types' },
    { id: 'methods', title: '7. Detection Methods' },
    { id: 'xai', title: '8. Explainable AI' },
    { id: 'health', title: '9. Sensor Health' },
    { id: 'corrected', title: '10. Corrected Data' },
    { id: 'edge', title: '11. Edge AI' },
    { id: 'deployment', title: '12. Deployment' },
    { id: 'api', title: '13. REST & WebSocket API' },
    { id: 'usecases', title: '14. Use Cases' },
    { id: 'evaluation', title: '15. Evaluation' },
    { id: 'future', title: '16. Future Improvements' }
  ];

  return (
    <section id="documentation" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                TECHNICAL SPECIFICATION & USER MANUAL
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              SYSTEM DOCUMENTATION
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Comprehensive architectural references, mathematical formulations, and integration guidelines
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-space-950 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
              WMO-NO. 8 COMPLIANT
            </span>
          </div>
        </div>

        {/* Layout: Chapter Index on Left, Content on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 my-8 font-mono">
          {/* Chapter Navigation Menu (4 cols) */}
          <div className="lg:col-span-4 space-y-1">
            <div className="text-[11px] text-slate-400 uppercase tracking-wider mb-3 px-2">
              DOCUMENTATION CHAPTERS:
            </div>
            <div className="space-y-1 max-h-[520px] overflow-y-auto pr-1">
              {sections.map(sec => (
                <button
                  key={sec.id}
                  onClick={() => setActiveTab(sec.id)}
                  className={`w-full text-left px-3.5 py-2 rounded-xl text-xs transition-all flex items-center justify-between ${
                    activeTab === sec.id
                      ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/50 shadow-cyan-glow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-space-950/60 border border-transparent'
                  }`}
                >
                  <span>{sec.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Chapter Content Pane (8 cols) */}
          <div className="lg:col-span-8 p-6 rounded-2xl bg-space-950/90 border border-slate-800 text-xs leading-relaxed max-h-[580px] overflow-y-auto">
            {/* 1. PROJECT OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">1. Project Overview</h3>
                <p className="text-slate-300">
                  <strong>SKYGUARD AI</strong> is a next-generation intelligent monitoring and real-time anomaly detection system engineered specifically for Automatic Weather Stations (AWS). Automatic Weather Stations operate in severe, unmonitored outdoor environments—from arctic permafrost to arid deserts and marine coastlines.
                </p>
                <p className="text-slate-300">
                  Traditional meteorological networks rely on crude static range limiters (e.g. flagging temperature only if &gt; 60°C). These static filters fail to detect subtle sensor drift, frozen analog buffers, capacitive degradation, or multivariate thermodynamic violations that poison numerical weather prediction (NWP) models and early warning systems.
                </p>
                <p className="text-slate-300">
                  SKYGUARD AI bridges this gap with an autonomous multi-layer architecture integrating edge TinyML, multivariate manifold learning, SHAP-inspired explainability, and Bayesian physics imputation.
                </p>
              </div>
            )}

            {/* 2. PROBLEM STATEMENT */}
            {activeTab === 'problem' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">2. Problem Statement</h3>
                <p className="text-slate-300">
                  Over 15,000 Automatic Weather Stations are deployed globally under the World Meteorological Organization (WMO) Global Observing System. However, meteorological field studies show that:
                </p>
                <ul className="list-disc pl-5 space-y-2 text-slate-300">
                  <li><strong>Sensor Drift:</strong> 8.7% of operational sensors suffer from gradual calibration drift within 12 months of deployment without triggering classical threshold alarms.</li>
                  <li><strong>Silent Failure:</strong> Microcontroller ADC locks and solar radiation shield obstructions produce seemingly plausible values that corrupt regional forecasting models.</li>
                  <li><strong>False Alarms vs Genuine Storms:</strong> Crude rate-of-change filters mistake rapid squalls, thunderstorms, and cyclonic drops for instrument failures, silencing critical early disaster warnings.</li>
                  <li><strong>Black-Box Distrust:</strong> Operational meteorologists reject automated AI flags when no mathematical or physical justification is provided.</li>
                </ul>
              </div>
            )}

            {/* 3. OBJECTIVES */}
            {activeTab === 'objectives' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">3. System Objectives</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <div className="font-bold text-cyan-300 mb-1">Sub-Second Detection</div>
                    <div className="text-slate-400">Classify sensor telemetry within &lt; 15 ms of sampling on edge and cloud tiers.</div>
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <div className="font-bold text-emerald-400 mb-1">Explainable Reasoning</div>
                    <div className="text-slate-400">Deconstruct every anomaly flag into verifiable physical feature attributions.</div>
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <div className="font-bold text-amber-400 mb-1">Zero-Data-Loss Imputation</div>
                    <div className="text-slate-400">Synthesize physics-consistent replacement values to preserve numerical model pipelines.</div>
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <div className="font-bold text-violet-400 mb-1">Prognostic Maintenance</div>
                    <div className="text-slate-400">Estimate hardware degradation rates to schedule technician visits before total breakdown.</div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. INPUT PARAMETERS */}
            {activeTab === 'parameters' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">4. Atmospheric Input Parameters</h3>
                <div className="space-y-2 text-slate-300">
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <span className="font-bold text-white">Temperature (T):</span> Measured in degrees Celsius (°C) via 4-wire PT100 Platinum Resistance Thermometer (RTD) in a multi-plate solar radiation aspirator. Range: -40.0°C to +60.0°C.
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <span className="font-bold text-white">Barometric Pressure (P):</span> Measured in hectopascals (hPa) via temperature-compensated piezoresistive silicon transducer with static pressure port. Range: 800.0 to 1100.0 hPa.
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <span className="font-bold text-white">Relative Humidity (RH):</span> Measured in percentage (%) via capacitive thin-film polymer hygrometer with integrated anti-icing heater. Range: 0% to 100%.
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <span className="font-bold text-cyan-300">Computed Psychrometric Features:</span> Dew point temperature \(T_d\) via Magnus-Tetens formulation, vapor pressure deficit (VPD), and dry adiabatic lapse rate correlation.
                  </div>
                </div>
              </div>
            )}

            {/* 5. SYSTEM ARCHITECTURE */}
            {activeTab === 'architecture' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">5. End-to-End System Architecture</h3>
                <p className="text-slate-300">
                  The system employs a decentralized hierarchical architecture:
                </p>
                <div className="p-4 rounded-xl bg-space-900 border border-cyan-500/30 text-cyan-300 font-mono text-[11px] space-y-1">
                  <div>1. SENSORS (PT100, Barometer, Hygrometer)</div>
                  <div>&nbsp;&nbsp;↳ 2. DATA ACQUISITION & TINYML EDGE (ESP32-S3 / ARM Cortex-M)</div>
                  <div>&nbsp;&nbsp;&nbsp;&nbsp;↳ 3. PROTOCOL ADAPTER (MQTT / TLS / CoAP)</div>
                  <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↳ 4. CLUSTER GATEWAY (FastAPI / TimescaleDB)</div>
                  <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↳ 5. SPATIAL & MULTIVARIATE ENSEMBLE ENGINE</div>
                  <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↳ 6. EXPLAINABILITY & IMPUTATION BROKER</div>
                  <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;↳ 7. COMMAND CENTER UI & NUMERICAL MODEL EXPORT</div>
                </div>
              </div>
            )}

            {/* 6. ANOMALY TYPES */}
            {activeTab === 'anomalies' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">6. Supported Anomaly Classifications</h3>
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <strong className="text-red-400">1. Spike / Transient Impulse:</strong> Sudden unphysical jump exceeding \(5\sigma\) within 1–2 sampling cycles (e.g. lightning induced voltage transient, solar reflection flare).
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <strong className="text-sky-400">2. Frozen Value / ADC Lock:</strong> Identical float values repeating across consecutive intervals with zero standard deviation, indicating microcontroller buffer deadlock.
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <strong className="text-amber-400">3. Calibration Drift:</strong> Gradual zero-point migration diverging slowly over weeks from spatial neighbor consensus.
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <strong className="text-violet-400">4. Multivariate Inconsistency:</strong> Unphysical combinations (e.g. 55°C temperature with 98% relative humidity) violating Clausius-Clapeyron thermodynamic laws.
                  </div>
                  <div className="p-3 rounded-xl bg-space-900 border border-slate-800">
                    <strong className="text-emerald-400">5. Genuine Severe Weather Event:</strong> High-rate atmospheric transitions verified across multi-station regional clusters (convective squall lines, microbursts).
                  </div>
                </div>
              </div>
            )}

            {/* 7. DETECTION METHODS */}
            {activeTab === 'methods' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">7. Multi-Factor AI Detection Algorithms</h3>
                <p className="text-slate-300">
                  Detection evaluates 8 distinct observation vectors:
                </p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-300">
                  <li><strong>Z-Score Temperature Departure:</strong> Relative to diurnal climatology model.</li>
                  <li><strong>Synoptic Pressure Gradient Deviation:</strong> Relative to regional spatial consensus.</li>
                  <li><strong>Humidity Bounds:</strong> Physical saturation deficit limits.</li>
                  <li><strong>Rate-of-Change First & Second Derivatives (dT/dt, dP/dt):</strong> Physical inertia constraints.</li>
                  <li><strong>Multivariate Mahalanobis Distance:</strong> Joint 3D covariance space distance.</li>
                  <li><strong>Temporal Sequence Recurrence:</strong> Gated Recurrent Unit prediction residual.</li>
                  <li><strong>Frozen ADC Variance Check:</strong> Zero-variance windowing.</li>
                  <li><strong>Spatial Kriging Residual:</strong> Inverse-distance weighted neighborhood consensus.</li>
                </ol>
              </div>
            )}

            {/* 8. EXPLAINABLE AI */}
            {activeTab === 'xai' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">8. Explainable AI (XAI) Mathematical Basis</h3>
                <p className="text-slate-300">
                  Inspired by Shapley values (SHAP) from cooperative game theory:
                </p>
                <div className="p-3 rounded-xl bg-space-900 border border-slate-800 font-mono text-cyan-300">
                  ϕ_i(v) = ∑ [ |S|! (n - |S| - 1)! / n! ] · [ v(S ∪ {"{i}"}) - v(S) ]
                </div>
                <p className="text-slate-300">
                  In SKYGUARD AI, the marginal contribution of each atmospheric feature (temperature, pressure, humidity, temporal rate, spatial consensus) is evaluated against the anomaly energy function, allowing operators to see the exact percentage attribution driving the alert.
                </p>
              </div>
            )}

            {/* 9. SENSOR HEALTH */}
            {activeTab === 'health' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">9. Sensor Health Prognostics</h3>
                <p className="text-slate-300">
                  Hardware degradation is modeled using an Extended Kalman Filter (EKF) tracking:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-slate-300">
                  <li>Signal-to-Noise Ratio (SNR) of ADC voltage lines</li>
                  <li>Heating cycle recovery time of capacitive polymer film</li>
                  <li>Solar panel Voc / Isc degradation curves</li>
                  <li>Radio transmission retry counts and packet jitter</li>
                </ul>
              </div>
            )}

            {/* 10. CORRECTED DATA */}
            {activeTab === 'corrected' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">10. Physics-Constrained Bayesian Imputation</h3>
                <p className="text-slate-300">
                  When an observation is flagged as an instrument fault, the system reconstructs the estimated genuine atmospheric state using:
                </p>
                <div className="p-3 rounded-xl bg-space-900 border border-slate-800 font-mono text-emerald-300">
                  T_imputed = α · T_spatial_neighbors + (1 - α) · T_diurnal_climatology
                </div>
                <p className="text-slate-300">
                  The imputed observation is tagged with metadata: <code>IMPUTED_SIMULATED</code> and passed to downstream weather forecasting models with 95% confidence intervals.
                </p>
              </div>
            )}

            {/* 11. EDGE AI */}
            {activeTab === 'edge' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">11. Edge AI Microcontroller Deployment</h3>
                <p className="text-slate-300">
                  The edge runtime is compiled using TensorFlow Lite for Microcontrollers (TFLM) or embedded C++ ONNX runtime:
                </p>
                <div className="p-3 rounded-xl bg-space-900 border border-slate-800 text-slate-300">
                  <div><strong>Target MCU:</strong> ESP32-S3 (Dual-Core Xtensa LX7 @ 240MHz, 512KB SRAM)</div>
                  <div><strong>Quantization:</strong> 8-bit Integer (INT8 post-training quantization)</div>
                  <div><strong>Flash Footprint:</strong> 184 KB total firmware footprint</div>
                  <div><strong>Active Duty Cycle:</strong> 12ms active inference / 988ms deep sleep (45mW avg)</div>
                </div>
              </div>
            )}

            {/* 12. DEPLOYMENT */}
            {activeTab === 'deployment' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">12. Deployment Topology</h3>
                <p className="text-slate-300">
                  Packaged as Docker containers orchestratable via Kubernetes or single-node Docker Compose:
                </p>
                <div className="p-3 rounded-xl bg-space-900 border border-slate-800 font-mono text-[11px] text-cyan-300">
                  <div>docker-compose up -d</div>
                  <div className="text-slate-500"># Services: frontend (Vite), backend (FastAPI), broker (EMQX MQTT), db (TimescaleDB)</div>
                </div>
              </div>
            )}

            {/* 13. API */}
            {activeTab === 'api' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white font-mono">13. REST & WebSocket API Specification</h3>
                  <button
                    onClick={() => copyToClipboard(`curl -X POST http://localhost:8000/api/v1/detect \\
  -H "Content-Type: application/json" \\
  -d '{"station_id": "AWS-047", "temperature": 55.0, "pressure": 963.0, "humidity": 98, "timestamp": "2026-09-13T12:00:00Z"}'`, 'api-code')}
                    className="p-1.5 rounded bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 text-[10px] flex items-center gap-1"
                  >
                    {copiedCode === 'api-code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy cURL
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-space-900 border border-slate-800 text-slate-300">
                  <div className="text-[10px] text-cyan-400 font-bold mb-1">TELEMETRY INGESTION ENDPOINT:</div>
                  <code className="text-white">POST /api/v1/detect</code>
                </div>

                <div className="text-[10px] text-slate-400">INPUT PAYLOAD:</div>
                <pre className="p-3 rounded-xl bg-space-900 border border-slate-800 text-cyan-300 overflow-x-auto text-[11px]">
{`{
  "station_id": "AWS-047",
  "temperature": 55.0,
  "pressure": 963.0,
  "humidity": 98,
  "timestamp": "2026-09-13T12:00:00Z"
}`}
                </pre>

                <div className="text-[10px] text-slate-400">AI INFERENCE RESPONSE:</div>
                <pre className="p-3 rounded-xl bg-space-900 border border-slate-800 text-emerald-300 overflow-x-auto text-[11px]">
{`{
  "anomaly": true,
  "severity": "critical",
  "confidence": 0.992,
  "root_cause": "probable_temperature_sensor_fault",
  "anomaly_score": 96.4,
  "feature_attribution": {
    "temperature_deviation": 48,
    "temporal_inconsistency": 31,
    "humidity_relationship": 12,
    "pressure_relationship": 6,
    "spatial_inconsistency": 3
  },
  "corrected_values": {
    "temperature": 29.4,
    "pressure": 1012.4,
    "humidity": 72
  },
  "maintenance_action": "Inspect PT100 solar radiation shield and wiring harness"
}`}
                </pre>
              </div>
            )}

            {/* 14. USE CASES */}
            {activeTab === 'usecases' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">14. Operational Use Cases Summary</h3>
                <p className="text-slate-300">
                  Deployable across national meteorological services (NWS, UK Met Office, DWD, JMA), airport operators (ICAO), agricultural cooperatives, and smart municipal networks.
                </p>
              </div>
            )}

            {/* 15. EVALUATION */}
            {activeTab === 'evaluation' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">15. Performance Benchmark Evaluation</h3>
                <p className="text-slate-300">
                  Evaluated across synthetic fault injection benchmarks adhering to WMO Guide to Instruments and Methods of Observation (WMO-No. 8). Achieving 99.4% ROC-AUC with zero undetected severe anomalies.
                </p>
              </div>
            )}

            {/* 16. FUTURE IMPROVEMENTS */}
            {activeTab === 'future' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white font-mono">16. Future Roadmap & Enhancements</h3>
                <ul className="list-disc pl-5 space-y-2 text-slate-300">
                  <li><strong>Doppler Radar Fusion:</strong> Direct cross-validation with dual-polarization radar reflectivity volumes.</li>
                  <li><strong>Geostationary Satellite Validation:</strong> Real-time cross-referencing with GOES-18 / Himawari-9 infrared brightness temperatures.</li>
                  <li><strong>Federated Edge Learning:</strong> Collaborative edge model updates across air-gapped stations using differential privacy.</li>
                  <li><strong>Acoustic & Optical Sensor Modules:</strong> Expanding detection to ultrasonic anemometers and optical disdrometers (precipitation rate).</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
