import React from 'react';
import { Cpu, Wifi, WifiOff, Battery, Zap, Shield, ArrowRight, ArrowDown, Database, Server, Radio } from 'lucide-react';

export function EdgeAI() {
  const pillars = [
    {
      title: 'Ultra-Low Power',
      value: '45 mW',
      desc: 'Runs on solar-charged LiFePO4 batteries during extended polar nights or continuous overcast conditions.',
      icon: Battery,
      color: 'text-emerald-400'
    },
    {
      title: 'Deterministic Low Latency',
      value: '< 12 ms',
      desc: 'Immediate on-chip inference eliminates round-trip cellular handshake delay, catching fast transient microbursts.',
      icon: Zap,
      color: 'text-cyan-400'
    },
    {
      title: '100% Offline Autonomy',
      value: 'Air-Gapped',
      desc: 'Stations continue full anomaly screening, buffer logging, and sensor fault isolation even during total satellite blackouts.',
      icon: WifiOff,
      color: 'text-amber-400'
    },
    {
      title: 'Reduced Bandwidth',
      value: '98.4% Less',
      desc: 'Transmits only validated anomaly vectors and compressed hourly summaries over costly Iridium satellite / LoRa links.',
      icon: Radio,
      color: 'text-violet-400'
    }
  ];

  return (
    <section id="edge-ai" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Cpu className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                EMBEDDED HARDWARE ACCELERATION
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              EDGE AI & MICROCONTROLLER TOPOLOGY
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Dual-tier architecture: TinyML on ESP32-S3 / ARM Cortex-M at the station + Cloud AI for macro analytics
            </p>
          </div>

          <span className="px-3 py-1 rounded-full bg-space-950 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
            TINYML ON-DEVICE RUNTIME
          </span>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 my-8 font-mono">
          {pillars.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div key={idx} className="p-5 rounded-2xl bg-space-950/70 border border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-300">{p.title}</span>
                  <Icon className={`w-4 h-4 ${p.color}`} />
                </div>
                <div className={`text-2xl font-extrabold ${p.color}`}>
                  {p.value}
                </div>
                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                  {p.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* Dual Tier Comparison Schematic */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-mono text-xs">
          {/* TIER 1: On-Station Edge AI */}
          <div className="p-6 rounded-2xl bg-space-950/80 border border-cyan-500/40 shadow-cyan-glow">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-cyan-300 font-bold">
              <span className="flex items-center gap-2">
                <Cpu className="w-4 h-4" /> TIER 1: ON-STATION EDGE AI (ESP32-S3 / CORTEX-M)
              </span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/40">
                LOCAL INFERENCE
              </span>
            </div>

            <div className="space-y-3 mt-4">
              <div className="p-3 rounded-xl bg-space-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200">1. Raw Analog / I2C Sensors</div>
                  <div className="text-[10px] text-slate-400">PT100 RTD • Piezoresistive Barometer • Capacitive Hygrometer</div>
                </div>
                <span className="text-cyan-400">1.0 Hz</span>
              </div>

              <div className="flex justify-center text-cyan-400">
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </div>

              <div className="p-3 rounded-xl bg-space-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200">2. ESP32-S3 / Dual-Core Xtensa LX7</div>
                  <div className="text-[10px] text-slate-400">240 MHz • 512KB SRAM • 8MB Octal Flash • Solar Harvester</div>
                </div>
                <span className="text-slate-400">Hardware</span>
              </div>

              <div className="flex justify-center text-cyan-400">
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </div>

              <div className="p-3 rounded-xl bg-space-900 border border-cyan-500/30 flex items-center justify-between">
                <div>
                  <div className="font-bold text-cyan-300">3. Quantized TinyML Inference Engine</div>
                  <div className="text-[10px] text-slate-400">TensorFlow Lite for Microcontrollers / INT8 Isolation Forest</div>
                </div>
                <span className="text-emerald-400 font-bold">&lt; 12 ms</span>
              </div>

              <div className="flex justify-center text-cyan-400">
                <ArrowDown className="w-4 h-4 animate-bounce" />
              </div>

              <div className="p-3 rounded-xl bg-space-900 border border-red-500/40 flex items-center justify-between">
                <div>
                  <div className="font-bold text-red-300">4. Local Real-Time Anomaly Triage</div>
                  <div className="text-[10px] text-slate-400">Immediate heater trigger for glaze removal • Relay trip • LoRa alert</div>
                </div>
                <span className="text-red-400 font-bold">Action</span>
              </div>
            </div>
          </div>

          {/* TIER 2: Gateway & Cloud AI */}
          <div className="p-6 rounded-2xl bg-space-950/80 border border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-slate-300 font-bold">
              <span className="flex items-center gap-2">
                <Server className="w-4 h-4 text-slate-400" /> TIER 2: REGIONAL GATEWAY & CLOUD AI
              </span>
              <span className="text-[10px] text-cyan-400 bg-space-900 px-2 py-0.5 rounded border border-slate-700">
                MACRO ANALYTICS
              </span>
            </div>

            <div className="space-y-3 mt-4">
              <div className="p-3 rounded-xl bg-space-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200">1. Edge Micro-Vectors & Exceptions</div>
                  <div className="text-[10px] text-slate-400">Filtered payloads transmitted over MQTT / TLS / CoAP</div>
                </div>
                <span className="text-slate-400">Uplink</span>
              </div>

              <div className="flex justify-center text-slate-600">
                <ArrowDown className="w-4 h-4" />
              </div>

              <div className="p-3 rounded-xl bg-space-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200">2. Regional Cellular / LoRaWAN Gateway</div>
                  <div className="text-[10px] text-slate-400">Concentrates telemetry from 10–50 surrounding AWS nodes</div>
                </div>
                <span className="text-slate-400">Ingress</span>
              </div>

              <div className="flex justify-center text-slate-600">
                <ArrowDown className="w-4 h-4" />
              </div>

              <div className="p-3 rounded-xl bg-space-900 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-200">3. Cloud AI Cluster (FastAPI / PyTorch)</div>
                  <div className="text-[10px] text-slate-400">Deep spatial kriging • SHAP explainability • Climatological baselining</div>
                </div>
                <span className="text-cyan-400 font-bold">Deep AI</span>
              </div>

              <div className="flex justify-center text-slate-600">
                <ArrowDown className="w-4 h-4" />
              </div>

              <div className="p-3 rounded-xl bg-space-900 border border-emerald-500/40 flex items-center justify-between">
                <div>
                  <div className="font-bold text-emerald-300">4. TimescaleDB & Numerical Weather Models</div>
                  <div className="text-[10px] text-slate-400">Imputed, verified observations piped directly into ECMWF / GFS ingest</div>
                </div>
                <span className="text-emerald-400 font-bold">Sync</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
