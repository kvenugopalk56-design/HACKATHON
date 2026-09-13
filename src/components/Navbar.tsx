import React, { useState } from 'react';
import { Shield, Activity, Radio, Cpu, Menu, X, EyeOff, Eye, Volume2, VolumeX, FileText } from 'lucide-react';

interface NavbarProps {
  metrics: {
    total: number;
    healthy: number;
    warning: number;
    critical: number;
  };
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  audioEnabled: boolean;
  onToggleAudio: () => void;
}

export function Navbar({
  metrics,
  reducedMotion,
  onToggleReducedMotion,
  audioEnabled,
  onToggleAudio
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Dashboard', href: '#dashboard' },
    { label: '3D Globe', href: '#globe-network' },
    { label: 'Anomaly Lab', href: '#anomaly-lab' },
    { label: 'Explainable AI', href: '#explainability' },
    { label: 'Sensor Health', href: '#sensor-health' },
    { label: 'Temporal', href: '#temporal' },
    { label: 'Multivariate', href: '#multivariate' },
    { label: 'Architecture', href: '#architecture' },
    { label: 'Edge AI', href: '#edge-ai' },
    { label: 'Use Cases', href: '#use-cases' },
    { label: 'Documentation', href: '#documentation' },
  ];

  const scrollTo = (href: string) => {
    setMobileMenuOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-space-950/80 backdrop-blur-xl border-b border-cyan-500/20">
      {/* Top Telemetry Ticker Bar */}
      <div className="hidden lg:flex items-center justify-between px-6 py-1 bg-space-900/60 border-b border-slate-800 text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-cyan-300 font-semibold tracking-wider">
              SKYGUARD AI — LIVE OBSERVATION NETWORK
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-300">
            <span>AWS STATIONS: <strong className="text-cyan-400">{metrics.total}</strong></span>
            <span>HEALTHY: <strong className="text-emerald-400">{metrics.healthy}</strong></span>
            <span>WARNING: <strong className="text-amber-400">{metrics.warning}</strong></span>
            <span>CRITICAL: <strong className="text-red-400">{metrics.critical}</strong></span>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <span className="text-slate-400">
            INGESTION LATENCY: <strong className="text-cyan-300">14.2 ms</strong>
          </span>
          <span className="text-slate-400">
            WMO BASELINE: <strong className="text-slate-200">ISO/IEC 17025</strong>
          </span>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            AI SYSTEM ONLINE
          </div>
        </div>
      </div>

      {/* Primary Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-400/40 flex items-center justify-center shadow-cyan-glow group-hover:border-cyan-400 transition-colors">
            <Shield className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-wider text-slate-100 font-mono">
                SKYGUARD<span className="text-cyan-400">.AI</span>
              </span>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                v2.4-PRO
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono hidden sm:block">
              Intelligent AWS Sensor Anomaly Engine
            </p>
          </div>
        </a>

        {/* Desktop Links */}
        <div className="hidden xl:flex items-center gap-1 text-xs font-mono">
          {navLinks.map((link) => (
            <button
              key={link.label}
              onClick={() => scrollTo(link.href)}
              className="px-2.5 py-1.5 rounded-lg text-slate-300 hover:text-cyan-300 hover:bg-cyan-950/40 transition-colors"
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Reduced Motion Toggle */}
          <button
            onClick={onToggleReducedMotion}
            title={reducedMotion ? 'Enable Full 3D Motion' : 'Enable Reduced Motion'}
            className="p-2 rounded-lg bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 transition-colors text-xs flex items-center gap-1"
          >
            {reducedMotion ? <EyeOff className="w-4 h-4 text-amber-400" /> : <Eye className="w-4 h-4 text-slate-400" />}
          </button>

          {/* Sound Toggle */}
          <button
            onClick={onToggleAudio}
            title={audioEnabled ? 'Mute Alert Sound FX' : 'Enable Alert Sound FX'}
            className="p-2 rounded-lg bg-space-900 border border-slate-700 text-slate-300 hover:text-cyan-300 transition-colors text-xs flex items-center gap-1"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          {/* CTA Quick Jump */}
          <button
            onClick={() => scrollTo('#anomaly-lab')}
            className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 font-bold font-mono text-xs shadow-cyan-glow hover:opacity-95 transition-opacity"
          >
            <Activity className="w-3.5 h-3.5" />
            Inject Anomaly
          </button>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-lg bg-space-900 border border-slate-800 text-slate-300"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-space-950/95 border-b border-cyan-500/30 px-4 py-4 space-y-2 backdrop-blur-2xl">
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            {navLinks.map((link) => (
              <button
                key={link.label}
                onClick={() => scrollTo(link.href)}
                className="text-left px-3 py-2 rounded-lg bg-space-900 border border-slate-800 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40"
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
            <span>STATIONS: <strong className="text-cyan-400">{metrics.total}</strong></span>
            <span className="text-emerald-400">● AI ONLINE</span>
          </div>
        </div>
      )}
    </nav>
  );
}
