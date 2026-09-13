import React from 'react';
import { Shield, Download, Terminal, Radio, Github, ExternalLink } from 'lucide-react';

export function Footer() {
  const exportTelemetryData = () => {
    const samplePayload = {
      system: 'SKYGUARD AI Meteorological Anomaly Platform',
      version: '2.4-PRO',
      timestamp: new Date().toISOString(),
      network_metrics: {
        total_stations: 248,
        healthy: 231,
        warning: 11,
        critical: 6
      },
      benchmark_station: {
        id: 'AWS-047',
        name: 'Metropolitan Core Observatory',
        temperature: 28.6,
        pressure: 1012.4,
        humidity: 72,
        dew_point: 23.0,
        health_score: 94
      },
      wmo_compliance: 'WMO-No. 8 / ISO 17025',
      disclaimer: 'DEMO / SIMULATED DATA for evaluation & hackathon demonstration.'
    };

    const blob = new Blob([JSON.stringify(samplePayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skyguard-ai-telemetry-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <footer className="border-t border-slate-800/80 bg-space-950/90 backdrop-blur-xl font-mono text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-8 border-b border-slate-800">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shadow-cyan-glow">
                <Shield className="w-4 h-4" />
              </div>
              <span className="text-base font-extrabold text-white tracking-wider">
                SKYGUARD<span className="text-cyan-400">.AI</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-space-900 border border-cyan-500/40 text-cyan-300">
                v2.4-PRO
              </span>
            </div>
            <p className="text-slate-400 max-w-md text-xs leading-relaxed">
              Intelligent Real-Time Anomaly Detection System for Temperature, Pressure, and Humidity Sensors in Automatic Weather Stations.
            </p>
          </div>

          {/* Quick Export and Status */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={exportTelemetryData}
              className="px-4 py-2 rounded-xl bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 transition-colors flex items-center gap-2 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Export Telemetry JSON
            </button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-space-900 border border-slate-800 text-slate-300 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>MQTT INGESTION ACTIVE</span>
            </div>
          </div>
        </div>

        {/* Scientific Integrity Disclaimer Notice */}
        <div className="my-8 p-4 rounded-2xl bg-space-900/40 border border-slate-800 text-[11px] text-slate-400 space-y-1 leading-relaxed">
          <div className="font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <span>● SCIENTIFIC INTEGRITY & DEMO DISCLOSURE</span>
          </div>
          <p>
            All atmospheric telemetry numbers, anomaly energy scores, SHAP-inspired feature attributions, and sensor health prognostics presented on this platform are generated via physically coupled atmospheric simulation engines for demonstration, hackathon presentation, and architectural evaluation.
          </p>
          <p className="text-slate-500">
            The service layer is architected with complete REST, WebSocket, and MQTT hooks to connect directly to physical Campbell Scientific / Vaisala AWS dataloggers and production Python/FastAPI ML backends.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-[11px]">
          <div>
            © 2026 SKYGUARD AI Autonomous Meteorological Systems. All rights reserved.
          </div>
          <div className="flex items-center gap-4">
            <span>WMO-No. 8 Standards</span>
            <span>•</span>
            <span>ISO/IEC 17025 Compliant Architecture</span>
            <span>•</span>
            <span>Autonomous AI Core</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
