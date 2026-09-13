import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis,
  Tooltip, CartesianGrid, ReferenceLine, Scatter
} from 'recharts';
import { Clock, Calendar, BarChart2, AlertTriangle, Eye, Layers } from 'lucide-react';
import { TimeSeriesPoint } from '../types';
import { telemetryEngine } from '../services/telemetryEngine';

type TimeRange = '24h' | '7d' | '30d' | 'seasonal';
type ParameterView = 'temp' | 'pressure' | 'humidity';

export function TemporalAnalysis() {
  const [selectedRange, setSelectedRange] = useState<TimeRange>('24h');
  const [selectedParam, setSelectedParam] = useState<ParameterView>('temp');
  const [showExpectedBand, setShowExpectedBand] = useState<boolean>(true);
  const [showMovingAvg, setShowMovingAvg] = useState<boolean>(true);

  // Generate realistic historical time series based on selected horizon
  const chartData = useMemo(() => {
    return telemetryEngine.generateTimeSeriesData(selectedRange);
  }, [selectedRange]);

  // Extract anomaly points for scatter overlay
  const anomalyPoints = useMemo(() => {
    return chartData.filter(d => d.isAnomaly);
  }, [chartData]);

  const ranges: { id: TimeRange; label: string }[] = [
    { id: '24h', label: '24 Hours' },
    { id: '7d', label: '7 Days' },
    { id: '30d', label: '30 Days' },
    { id: 'seasonal', label: 'Seasonal' },
  ];

  const params: { id: ParameterView; label: string; unit: string }[] = [
    { id: 'temp', label: 'Temperature', unit: '°C' },
    { id: 'pressure', label: 'Pressure', unit: 'hPa' },
    { id: 'humidity', label: 'Humidity', unit: '%' },
  ];

  return (
    <section id="temporal" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-cyan-500/20 shadow-2xl relative">
        {/* Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-5 h-5 text-cyan-400" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                TEMPORAL & CLIMATOLOGICAL REASONING
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              TEMPORAL & SEASONAL ANOMALY ANALYSIS
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Multi-horizon physical envelope verification against learned diurnal & synoptic trends
            </p>
          </div>

          {/* Range Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-space-950 p-1 border border-slate-800">
              {ranges.map(r => (
                <button
                  key={r.id}
                  onClick={() => setSelectedRange(r.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
                    selectedRange === r.id
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-cyan-glow'
                      : 'text-slate-400 hover:text-cyan-300'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Parameter Switcher */}
            <div className="inline-flex rounded-lg bg-space-950 p-1 border border-slate-800">
              {params.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedParam(p.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
                    selectedParam === p.id
                      ? 'bg-space-850 text-cyan-300 font-bold border border-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Legend & Layer Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-4 my-5 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
              <span className="w-3 h-0.5 bg-cyan-400" /> Actual Observations
            </span>
            <span className="flex items-center gap-1.5 text-sky-300/70">
              <span className="w-3 h-2 bg-cyan-500/20 border border-cyan-500/40 rounded-sm" /> Expected Physical Envelope
            </span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-3 h-0.5 border-b border-dashed border-slate-400" /> Moving Average Trend
            </span>
            <span className="flex items-center gap-1.5 text-red-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" /> Flagged Outliers ({anomalyPoints.length})
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowExpectedBand(!showExpectedBand)}
              className={`px-2.5 py-1 rounded border text-[11px] flex items-center gap-1.5 transition-colors ${
                showExpectedBand ? 'bg-space-900 border-cyan-500/40 text-cyan-300' : 'bg-space-950 border-slate-800 text-slate-500'
              }`}
            >
              <Layers className="w-3 h-3" />
              {showExpectedBand ? 'Hide Range Band' : 'Show Range Band'}
            </button>

            <button
              onClick={() => setShowMovingAvg(!showMovingAvg)}
              className={`px-2.5 py-1 rounded border text-[11px] flex items-center gap-1.5 transition-colors ${
                showMovingAvg ? 'bg-space-900 border-cyan-500/40 text-cyan-300' : 'bg-space-950 border-slate-800 text-slate-500'
              }`}
            >
              <BarChart2 className="w-3 h-3" />
              {showMovingAvg ? 'Hide Trend' : 'Show Trend'}
            </button>
          </div>
        </div>

        {/* Recharts Chart Area */}
        <div className="h-[380px] sm:h-[420px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <defs>
                <linearGradient id="expectedBandGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00f0ff" stopOpacity={0.16} />
                  <stop offset="100%" stopColor="#00f0ff" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />

              <XAxis
                dataKey="time"
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={{ stroke: '#334155' }}
              />

              <YAxis
                stroke="#64748b"
                tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'monospace' }}
                tickLine={{ stroke: '#334155' }}
                domain={selectedParam === 'temp' ? ['auto', 'auto'] : selectedParam === 'pressure' ? [960, 1040] : [0, 100]}
              />

              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as TimeSeriesPoint;
                    return (
                      <div className="bg-space-950/95 border border-cyan-500/40 p-3 rounded-xl shadow-cyan-glow font-mono text-xs backdrop-blur-md">
                        <div className="text-cyan-300 font-bold mb-1 border-b border-slate-800 pb-1 flex items-center justify-between gap-4">
                          <span>TIMESTAMP: {data.time}</span>
                          {data.isAnomaly && (
                            <span className="text-[10px] bg-red-950 text-red-300 px-1.5 py-0.5 rounded border border-red-500/50">
                              ANOMALY
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between gap-4 text-slate-200">
                            <span>Actual Reading:</span>
                            <strong className={data.isAnomaly ? 'text-red-400' : 'text-cyan-300'}>
                              {selectedParam === 'temp' ? `${data.actualTemp} °C` : selectedParam === 'pressure' ? `${data.actualPressure} hPa` : `${data.actualHumidity} %`}
                            </strong>
                          </div>
                          {selectedParam === 'temp' && (
                            <>
                              <div className="flex justify-between gap-4 text-slate-400">
                                <span>Expected Range:</span>
                                <span>{data.expectedMinTemp} – {data.expectedMaxTemp} °C</span>
                              </div>
                              <div className="flex justify-between gap-4 text-slate-400">
                                <span>Moving Average:</span>
                                <span>{data.movingAverageTemp} °C</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />

              {/* Expected Physical Range Band (Min/Max Envelope) */}
              {showExpectedBand && selectedParam === 'temp' && (
                <>
                  <Area
                    dataKey="expectedMaxTemp"
                    stroke="none"
                    fill="url(#expectedBandGrad)"
                    name="Expected Envelope Upper"
                  />
                  <Line
                    type="monotone"
                    dataKey="expectedMaxTemp"
                    stroke="#00f0ff"
                    strokeOpacity={0.25}
                    strokeDasharray="2 2"
                    dot={false}
                    name="Upper Bound"
                  />
                  <Line
                    type="monotone"
                    dataKey="expectedMinTemp"
                    stroke="#00f0ff"
                    strokeOpacity={0.25}
                    strokeDasharray="2 2"
                    dot={false}
                    name="Lower Bound"
                  />
                </>
              )}

              {/* Moving Average */}
              {showMovingAvg && selectedParam === 'temp' && (
                <Line
                  type="monotone"
                  dataKey="movingAverageTemp"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                  name="Moving Average"
                />
              )}

              {/* Actual Observations Line */}
              <Line
                type="monotone"
                dataKey={selectedParam === 'temp' ? 'actualTemp' : selectedParam === 'pressure' ? 'actualPressure' : 'actualHumidity'}
                stroke="#00f0ff"
                strokeWidth={2.2}
                dot={(props: any) => {
                  const { cx, cy, payload } = props;
                  if (payload.isAnomaly) {
                    return (
                      <circle
                        key={`anomaly-dot-${payload.timestamp}`}
                        cx={cx}
                        cy={cy}
                        r={6}
                        fill="#ef4444"
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    );
                  }
                  return <circle key={cx} cx={cx} cy={cy} r={2} fill="#00f0ff" opacity={0.6} />;
                }}
                activeDot={{ r: 6, fill: '#ffffff', stroke: '#00f0ff', strokeWidth: 2 }}
                name="Actual Observations"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Temporal Diagnostics Footer */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-slate-400">
          <span>Temporal Kernel: LSTM / AutoRegressive Time-Aware Recurrent Filter</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-space-950 border border-slate-800 text-slate-400">
            DEMO / REALISTIC TIME-SERIES SIMULATION
          </span>
        </div>
      </div>
    </section>
  );
}
