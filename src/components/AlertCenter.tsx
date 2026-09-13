import React, { useState } from 'react';
import { Bell, AlertTriangle, ShieldAlert, CheckCircle, Clock, Filter, Check, Wrench, ShieldCheck } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AlertItem } from '../types';

interface AlertCenterProps {
  alerts: AlertItem[];
  onAcknowledgeAlert: (id: string) => void;
  onResolveAlert: (id: string) => void;
}

type AlertFilter = 'ALL' | 'CRITICAL' | 'WARNING' | 'RESOLVED';

export function AlertCenter({ alerts, onAcknowledgeAlert, onResolveAlert }: AlertCenterProps) {
  const [activeFilter, setActiveFilter] = useState<AlertFilter>('ALL');

  const filteredAlerts = alerts.filter(alert => {
    if (activeFilter === 'ALL') return !alert.resolved;
    if (activeFilter === 'CRITICAL') return alert.severity === 'CRITICAL' && !alert.resolved;
    if (activeFilter === 'WARNING') return alert.severity === 'WARNING' && !alert.resolved;
    if (activeFilter === 'RESOLVED') return alert.resolved;
    return true;
  });

  const handleResolve = (id: string) => {
    onResolveAlert(id);
    confetti({
      particleCount: 40,
      spread: 50,
      origin: { y: 0.7 },
      colors: ['#10b981', '#00f0ff']
    });
  };

  return (
    <section id="alerts" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Bell className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                REAL-TIME INCIDENT TRIAGE
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              INTELLIGENT ALERT COMMAND CENTER
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Automated telemetry exception logging with diagnostic confidence scoring and automated mitigation
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2">
            {(['ALL', 'CRITICAL', 'WARNING', 'RESOLVED'] as AlertFilter[]).map(f => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                  activeFilter === f
                    ? 'bg-cyan-500 text-slate-950 font-bold shadow-cyan-glow'
                    : 'bg-space-950 text-slate-400 hover:text-cyan-300 border border-slate-800'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Alerts List */}
        <div className="mt-6 space-y-3 font-mono">
          {filteredAlerts.length === 0 ? (
            <div className="p-12 text-center text-slate-400 rounded-2xl bg-space-950/40 border border-slate-800">
              <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-200">No active incidents in this queue</div>
              <div className="text-xs text-slate-500 mt-1">All atmospheric telemetry nodes operating within nominal thresholds.</div>
            </div>
          ) : (
            filteredAlerts.map(alert => {
              const isCrit = alert.severity === 'CRITICAL';
              const isWarn = alert.severity === 'WARNING';

              return (
                <div
                  key={alert.id}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    alert.resolved
                      ? 'bg-space-950/40 border-slate-800/80 opacity-60'
                      : isCrit
                      ? 'glass-panel-danger border-red-500/40 shadow-red-glow'
                      : isWarn
                      ? 'glass-panel-warning border-amber-500/40'
                      : 'glass-panel border-cyan-500/30'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      alert.resolved
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : isCrit
                        ? 'bg-red-500/20 text-red-400 border border-red-500/50 animate-pulse'
                        : isWarn
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/50'
                        : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/50'
                    }`}>
                      {alert.resolved ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          alert.resolved
                            ? 'bg-slate-900 text-slate-400 border-slate-700'
                            : isCrit
                            ? 'bg-red-950 text-red-300 border-red-500/60'
                            : isWarn
                            ? 'bg-amber-950 text-amber-300 border-amber-500/60'
                            : 'bg-cyan-950 text-cyan-300 border-cyan-500/60'
                        }`}>
                          {alert.severity}
                        </span>

                        <span className="text-cyan-300 font-bold text-xs">
                          {alert.stationId}
                        </span>
                        <span className="text-slate-400 text-xs">
                          — {alert.stationName}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {alert.timestamp}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-200 mt-1 leading-snug">
                        {alert.message}
                      </p>

                      <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2">
                        <span>
                          Diagnostic Confidence: <strong className="text-emerald-400">{(alert.confidence * 100).toFixed(1)}%</strong>
                        </span>
                        {alert.acknowledged && !alert.resolved && (
                          <span className="text-amber-300 text-[10px]">● Acknowledged by Analyst</span>
                        )}
                        {alert.resolved && (
                          <span className="text-emerald-400 text-[10px]">● Imputed & Resolved</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  {!alert.resolved && (
                    <div className="flex items-center gap-2 self-end lg:self-center shrink-0">
                      {!alert.acknowledged && (
                        <button
                          onClick={() => onAcknowledgeAlert(alert.id)}
                          className="px-3 py-1.5 rounded-lg bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 hover:border-cyan-400 text-xs transition-colors flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Acknowledge
                        </button>
                      )}

                      <button
                        onClick={() => handleResolve(alert.id)}
                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold text-xs shadow-cyan-glow hover:opacity-95 transition-opacity flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Impute & Resolve
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
