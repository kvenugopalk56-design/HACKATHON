import React, { useState } from 'react';
import { 
  CloudRain, Globe, AlertTriangle, Plane, Sprout, 
  Microscope, Building2, Wind, ArrowRight, ShieldCheck 
} from 'lucide-react';

export function UseCases() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const cases = [
    {
      title: 'Numerical Weather Forecasting',
      subtitle: 'NWP Data Assimilation Guard',
      desc: 'Prevents corrupted AWS observations from poisoning 4D-Var data assimilation pipelines in ECMWF, GFS, and WRF forecast models.',
      impact: 'Eliminates 99.1% of dirty observation artifacts in numerical initialization grids.',
      icon: CloudRain,
      color: 'text-cyan-400',
      borderHover: 'hover:border-cyan-400/60'
    },
    {
      title: 'Climate Monitoring & Baselines',
      subtitle: 'Decadal Trend Integrity',
      desc: 'Identifies ultra-slow sensor calibration drift (e.g. 0.05°C/year) separating genuine decadal global warming from hardware degradation.',
      impact: 'Preserves climatological baseline accuracy complying with WMO-No. 8 standards.',
      icon: Globe,
      color: 'text-emerald-400',
      borderHover: 'hover:border-emerald-400/60'
    },
    {
      title: 'Disaster Management & Early Warning',
      subtitle: 'Severe Weather Verification',
      desc: 'Instantly discriminates between true convective squalls / cyclonic pressure drops and physical sensor diaphragm malfunctions.',
      impact: 'Reduces false civil defense alarms while guaranteeing zero missed extreme events.',
      icon: AlertTriangle,
      color: 'text-red-400',
      borderHover: 'hover:border-red-400/60'
    },
    {
      title: 'Aviation & Aerodrome Safety',
      subtitle: 'Automated METAR / SPECI Verification',
      desc: 'Validates airport runway weather stations, preventing anomalous altimeter setting and dew-point errors that impact aircraft flight performance.',
      impact: 'Guarantees ICAO Annex 3 compliant runway altimeter setting reporting.',
      icon: Plane,
      color: 'text-sky-400',
      borderHover: 'hover:border-sky-400/60'
    },
    {
      title: 'Precision Agriculture',
      subtitle: 'Crop Canopy Microclimate Protection',
      desc: 'Detects localized frost risk, soil saturation vapor pressure deficits (VPD), and faulty leaf-temperature thermocouple spikes.',
      impact: 'Saves up to 28% water usage through verified evapotranspiration scheduling.',
      icon: Sprout,
      color: 'text-lime-400',
      borderHover: 'hover:border-lime-400/60'
    },
    {
      title: 'Scientific Cryosphere Research',
      subtitle: 'Extreme Environment Observatories',
      desc: 'Maintains autonomous sensor screening in uninhabited Arctic, Antarctic, and Himalayan alpine stations subject to severe icing.',
      impact: 'Filters rime-ice accretion errors on anemometers and hygrometers automatically.',
      icon: Microscope,
      color: 'text-violet-400',
      borderHover: 'hover:border-violet-400/60'
    },
    {
      title: 'Smart Cities & Urban Heat Islands',
      subtitle: 'Hyperlocal Dense Sensor Meshes',
      desc: 'Filters anthropogenic thermal bias (e.g. vehicle exhaust, AC condenser plumes) from municipal street-level weather sensors.',
      impact: 'Maps true urban heat island microclimates with 100m geospatial resolution.',
      icon: Building2,
      color: 'text-amber-400',
      borderHover: 'hover:border-amber-400/60'
    },
    {
      title: 'Environmental & Air Quality',
      subtitle: 'Thermal Inversion Detection',
      desc: 'Monitors atmospheric boundary layer stability and nocturnal thermal inversions that trap hazardous particulate matter (PM2.5).',
      impact: 'Synchronizes industrial emission controls with verified meteorological ventilation.',
      icon: Wind,
      color: 'text-teal-400',
      borderHover: 'hover:border-teal-400/60'
    }
  ];

  return (
    <section id="use-cases" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                MISSION-CRITICAL IMPACT
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              OPERATIONAL USE CASES & SECTOR APPLICATIONS
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Where real-time sensor verification and explainable AI deliver direct economic and life-saving value
            </p>
          </div>

          <span className="px-3 py-1 rounded-full bg-space-950 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
            8 HIGH-IMPACT SECTORS
          </span>
        </div>

        {/* 8 Interactive Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 my-8">
          {cases.map((c, idx) => {
            const Icon = c.icon;
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={c.title}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`p-5 rounded-2xl bg-space-950/70 border border-slate-800/90 font-mono transition-all duration-300 flex flex-col justify-between cursor-pointer ${c.borderHover} ${
                  isHovered ? 'shadow-cyan-glow scale-[1.03] bg-space-900/80 -translate-y-1' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-space-900 border border-slate-700/80 flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${c.color}`} />
                    </div>
                    <span className="text-[10px] text-slate-500 font-mono">0{idx + 1}</span>
                  </div>

                  <h3 className="text-sm font-bold text-white mb-1">
                    {c.title}
                  </h3>

                  <div className={`text-[11px] font-semibold ${c.color} mb-2`}>
                    {c.subtitle}
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    {c.desc}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-900">
                  <div className="text-[10px] text-slate-500 uppercase mb-1">OPERATIONAL VALUE</div>
                  <div className="text-xs font-bold text-slate-200">
                    {c.impact}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
