import React from 'react';
import { X, MapPin, Radio, Activity, AlertTriangle, CheckCircle2, ShieldAlert, Cpu, ArrowRight } from 'lucide-react';
import { WeatherStation } from '../types';

interface StationModalProps {
  station: WeatherStation | null;
  onClose: () => void;
  onSetAsPrimaryBenchmark?: (station: WeatherStation) => void;
}

export function StationModal({ station, onClose, onSetAsPrimaryBenchmark }: StationModalProps) {
  if (!station) return null;

  const isCrit = station.status === 'critical';
  const isWarn = station.status === 'warning';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-space-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-lg p-6 rounded-3xl glass-panel-glow border border-cyan-500/40 shadow-2xl font-mono text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-space-900 border border-slate-700 text-slate-400 hover:text-white hover:border-cyan-400 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">
            STATION TELEMETRY DOSSIER
          </span>
        </div>

        <div className="flex items-baseline justify-between pr-8">
          <h3 className="text-xl font-extrabold text-white">
            {station.id}
          </h3>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
            isCrit
              ? 'bg-red-950 text-red-300 border-red-500/60 shadow-red-glow'
              : isWarn
              ? 'bg-amber-950 text-amber-300 border-amber-500/60'
              : 'bg-emerald-950 text-emerald-300 border-emerald-500/60'
          }`}>
            {station.status.toUpperCase()}
          </span>
        </div>

        <p className="text-slate-300 text-xs mt-1">
          {station.name}
        </p>

        {/* Geospatial Coordinates */}
        <div className="grid grid-cols-3 gap-2 my-4 p-3 rounded-xl bg-space-950/80 border border-slate-800 text-[11px]">
          <div>
            <div className="text-[9px] text-slate-500 uppercase">LATITUDE</div>
            <div className="text-slate-200 font-bold">{station.lat}° N</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-500 uppercase">LONGITUDE</div>
            <div className="text-slate-200 font-bold">{station.lng}° E</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-500 uppercase">ELEVATION</div>
            <div className="text-cyan-300 font-bold">{station.elevation} m</div>
          </div>
        </div>

        {/* Telemetry Snapshot */}
        <div className="grid grid-cols-3 gap-3 my-4">
          <div className="p-3 rounded-xl bg-space-900/60 border border-slate-800">
            <div className="text-[9px] text-slate-400 uppercase">TEMPERATURE</div>
            <div className="text-lg font-bold text-white mt-0.5">
              {station.temperature.toFixed(1)} <span className="text-xs text-cyan-400">°C</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-space-900/60 border border-slate-800">
            <div className="text-[9px] text-slate-400 uppercase">PRESSURE</div>
            <div className="text-lg font-bold text-white mt-0.5">
              {station.pressure.toFixed(1)} <span className="text-xs text-cyan-400">hPa</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-space-900/60 border border-slate-800">
            <div className="text-[9px] text-slate-400 uppercase">HUMIDITY</div>
            <div className="text-lg font-bold text-white mt-0.5">
              {station.humidity} <span className="text-xs text-cyan-400">%</span>
            </div>
          </div>
        </div>

        {/* Health & Anomaly Ratings */}
        <div className="space-y-2 p-3.5 rounded-xl bg-space-950/60 border border-slate-800 mb-6">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Hardware Health Score:</span>
            <span className="text-emerald-400 font-bold">{station.healthScore}%</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Anomaly Energy Score:</span>
            <span className={station.anomalyScore > 50 ? 'text-red-400 font-bold' : 'text-cyan-300 font-bold'}>
              {station.anomalyScore}%
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Active Alert Tickets:</span>
            <span className="text-slate-200">{station.activeAlerts}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Last Telemetry Ingest:</span>
            <span className="text-slate-200">{station.lastUpdated}</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-space-900 border border-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            Dismiss
          </button>

          {onSetAsPrimaryBenchmark && (
            <button
              onClick={() => {
                onSetAsPrimaryBenchmark(station);
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold shadow-cyan-glow hover:opacity-95 transition-opacity flex items-center gap-1.5"
            >
              <span>Load in Anomaly Lab</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
