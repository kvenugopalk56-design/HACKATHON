import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { LiveDashboard } from './components/LiveDashboard';
import { GlobeScene } from './components/3d/GlobeScene';
import { AnomalySimulator } from './components/AnomalySimulator';
import { ExplainableAI } from './components/ExplainableAI';
import { SensorHealth } from './components/SensorHealth';
import { TemporalAnalysis } from './components/TemporalAnalysis';
import { MultivariateSection } from './components/MultivariateSection';
import { AlertCenter } from './components/AlertCenter';
import { AIArchitecture } from './components/AIArchitecture';
import { ModelTechnologies } from './components/ModelTechnologies';
import { EdgeAI } from './components/EdgeAI';
import { UseCases } from './components/UseCases';
import { GrandChallenge } from './components/GrandChallenge';
import { EvaluationMetrics } from './components/EvaluationMetrics';
import { Documentation } from './components/Documentation';
import { StationModal } from './components/StationModal';
import { Footer } from './components/Footer';

import { WeatherStation, AlertItem, AnomalyDetectionResult, SensorHealthMetrics } from './types';
import { stationService } from './services/stationService';
import { telemetryEngine } from './services/telemetryEngine';
import { anomalyDetector } from './services/anomalyDetector';

export function App() {
  // Global stations
  const [stations, setStations] = useState<WeatherStation[]>([]);
  const [selectedStation, setSelectedStation] = useState<WeatherStation | null>(null);
  const [networkMetrics, setNetworkMetrics] = useState({
    total: 248,
    healthy: 231,
    warning: 11,
    critical: 6
  });

  // Current focal telemetry (AWS-047)
  const [telemetry, setTelemetry] = useState({
    temperature: 28.6,
    pressure: 1012.4,
    humidity: 72,
    dewPoint: 23.0,
    timestamp: new Date().toISOString()
  });

  // Rolling sparkline historical buffer
  const [history, setHistory] = useState<{
    temp: number[];
    press: number[];
    humidity: number[];
  }>({
    temp: [28.2, 28.3, 28.5, 28.4, 28.6, 28.7, 28.6],
    press: [1012.8, 1012.6, 1012.5, 1012.6, 1012.4, 1012.5, 1012.4],
    humidity: [74, 73, 72, 73, 72, 71, 72]
  });

  // Interactive slider values for simulation lab
  const [simValues, setSimValues] = useState({
    temperature: 28.6,
    pressure: 1012.4,
    humidity: 72
  });

  // Real-time AI detection verdict
  const [detectionResult, setDetectionResult] = useState<AnomalyDetectionResult>(() => {
    return anomalyDetector.evaluate({
      temperature: 28.6,
      pressure: 1012.4,
      humidity: 72
    });
  });

  // Alerts feed
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  // Sensor health
  const [healthStationId, setHealthStationId] = useState<string>('AWS-047');
  const [sensorHealth, setSensorHealth] = useState<SensorHealthMetrics>(() => {
    return stationService.getSensorHealth('AWS-047');
  });

  // UI preferences
  const [isAutoStreaming, setIsAutoStreaming] = useState<boolean>(true);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);

  // Initialize data on mount
  useEffect(() => {
    stationService.getStations().then(stns => {
      setStations(stns);
      setNetworkMetrics(stationService.getNetworkMetrics());
    });
    stationService.getAlerts().then(alrts => {
      setAlerts(alrts);
    });
  }, []);

  // Recalculate sensor health when station changes
  useEffect(() => {
    setSensorHealth(stationService.getSensorHealth(healthStationId));
  }, [healthStationId]);

  // Execute single telemetry tick
  const handleTick = useCallback(() => {
    const next = telemetryEngine.nextTick();
    setTelemetry(next);
    setSimValues({
      temperature: next.temperature,
      pressure: next.pressure,
      humidity: next.humidity
    });

    // Update sparklines
    setHistory(prev => ({
      temp: [...prev.temp.slice(-14), next.temperature],
      press: [...prev.press.slice(-14), next.pressure],
      humidity: [...prev.humidity.slice(-14), next.humidity]
    }));

    // Run AI detection
    const result = anomalyDetector.evaluate({
      temperature: next.temperature,
      pressure: next.pressure,
      humidity: next.humidity
    });
    setDetectionResult(result);
  }, []);

  // Periodic live telemetry simulation stream
  useEffect(() => {
    if (!isAutoStreaming) return;
    const timer = setInterval(() => {
      handleTick();
    }, 2800);
    return () => clearInterval(timer);
  }, [isAutoStreaming, handleTick]);

  // Handle user adjusting simulation sliders
  const handleUpdateSimValues = (newVals: { temperature: number; pressure: number; humidity: number }) => {
    setIsAutoStreaming(false); // pause auto-tick to let user explore
    setSimValues(newVals);
    setTelemetry(prev => ({
      ...prev,
      ...newVals,
      dewPoint: Number((newVals.temperature - ((100 - newVals.humidity) / 5)).toFixed(1))
    }));

    const result = anomalyDetector.evaluate({
      temperature: newVals.temperature,
      pressure: newVals.pressure,
      humidity: newVals.humidity,
      previousTemp: telemetry.temperature,
      previousPressure: telemetry.pressure,
      previousHumidity: telemetry.humidity
    });
    setDetectionResult(result);
  };

  // Handle Inject Preset
  const handleInjectPreset = async (preset: 'extreme_heat' | 'barometric_plunge' | 'sensor_freeze' | 'drift' | 'nominal') => {
    setIsAutoStreaming(false);

    let vals = { temperature: 28.6, pressure: 1012.4, humidity: 72 };
    if (preset === 'extreme_heat') {
      vals = { temperature: 55.0, pressure: 963.0, humidity: 98 };
    } else if (preset === 'barometric_plunge') {
      vals = { temperature: 29.0, pressure: 920.0, humidity: 65 };
    } else if (preset === 'sensor_freeze') {
      vals = { temperature: 28.6, pressure: 1012.4, humidity: 72 };
    } else if (preset === 'drift') {
      vals = { temperature: 38.5, pressure: 996.0, humidity: 35 };
    }

    setSimValues(vals);
    setTelemetry(prev => ({
      ...prev,
      ...vals,
      dewPoint: Number((vals.temperature - ((100 - vals.humidity) / 5)).toFixed(1))
    }));

    // Update history sparkline with spike
    setHistory(prev => ({
      temp: [...prev.temp.slice(-14), vals.temperature],
      press: [...prev.press.slice(-14), vals.pressure],
      humidity: [...prev.humidity.slice(-14), vals.humidity]
    }));

    const result = anomalyDetector.evaluate({
      temperature: vals.temperature,
      pressure: vals.pressure,
      humidity: vals.humidity,
      previousTemp: telemetry.temperature,
      previousPressure: telemetry.pressure,
      previousHumidity: telemetry.humidity
    });
    setDetectionResult(result);

    // If critical anomaly, push live alert
    if (result.isAnomaly) {
      const newAlert = await stationService.addInjectedAlert({
        stationId: 'AWS-047',
        stationName: 'Metropolitan Core Observatory',
        severity: result.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
        message: `${result.rootCause} (Observed: ${vals.temperature}°C, ${vals.pressure} hPa, ${vals.humidity}%)`,
        confidence: result.confidence,
        anomalyType: result.anomalyType
      });
      setAlerts(prev => [newAlert, ...prev]);
    }
  };

  // Alert actions
  const handleAcknowledgeAlert = (id: string) => {
    stationService.acknowledgeAlert(id);
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  const handleResolveAlert = (id: string) => {
    stationService.resolveAlert(id);
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, resolved: true } : a));
  };

  return (
    <div className={`min-h-screen bg-space-950 text-slate-100 ${reducedMotion ? 'reduced-motion' : ''}`}>
      {/* Fixed HUD Navbar */}
      <Navbar
        metrics={networkMetrics}
        reducedMotion={reducedMotion}
        onToggleReducedMotion={() => setReducedMotion(!reducedMotion)}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled(!audioEnabled)}
      />

      {/* 1. Hero Section */}
      <Hero currentTelemetry={telemetry} />

      {/* 2. Live AI Telemetry Dashboard */}
      <LiveDashboard
        telemetry={telemetry}
        metrics={networkMetrics}
        detectionResult={detectionResult}
        history={history}
        onRefreshTick={handleTick}
        isAutoStreaming={isAutoStreaming}
        onToggleAutoStreaming={() => setIsAutoStreaming(!isAutoStreaming)}
      />

      {/* 3. 3D AWS Network & 3D Digital Twin Earth */}
      <section id="globe-network" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">
                PLANETARY OBSERVATION TOPOLOGY
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-mono text-white">
              3D GLOBAL AUTOMATIC WEATHER STATION NETWORK
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Rotate, zoom, and click any node to inspect real-time sensor telemetries, health scores, and active alerts
            </p>
          </div>
        </div>

        <GlobeScene
          stations={stations}
          selectedStation={selectedStation}
          onSelectStation={(stn) => setSelectedStation(stn)}
        />
      </section>

      {/* 4. Interactive Anomaly Simulator & Detector */}
      <AnomalySimulator
        currentValues={simValues}
        detectionResult={detectionResult}
        onUpdateValues={handleUpdateSimValues}
        onInjectPreset={handleInjectPreset}
        audioEnabled={audioEnabled}
      />

      {/* 5. Explainable AI (XAI) Attribution Breakdown */}
      <ExplainableAI
        attribution={detectionResult.featureAttribution}
        isAnomaly={detectionResult.isAnomaly}
        rootCause={detectionResult.rootCause}
        detailedExplanation={detectionResult.detailedExplanation}
      />

      {/* 6. Sensor Health & Hardware Degradation Gauges */}
      <SensorHealth
        metrics={sensorHealth}
        selectedStationId={healthStationId}
        onSelectStation={(id) => setHealthStationId(id)}
      />

      {/* 7. Temporal & Seasonal Analysis */}
      <TemporalAnalysis />

      {/* 8. Multivariate 3D Consistency Manifold */}
      <MultivariateSection
        currentValues={simValues}
        detectionResult={detectionResult}
      />

      {/* 9. Live Alert Center Feed */}
      <AlertCenter
        alerts={alerts}
        onAcknowledgeAlert={handleAcknowledgeAlert}
        onResolveAlert={handleResolveAlert}
      />

      {/* 10. AI Architecture Pipeline */}
      <AIArchitecture />

      {/* 11. Model Technologies Benchmark */}
      <ModelTechnologies />

      {/* 12. Edge AI & Microcontroller Topology */}
      <EdgeAI />

      {/* 13. Operational Use Cases */}
      <UseCases />

      {/* 14. Grand Challenge Cinematic Section */}
      <GrandChallenge />

      {/* 15. Evaluation Radial Rubric */}
      <EvaluationMetrics />

      {/* 16. Technical Documentation Manual */}
      <Documentation />

      {/* Station Dossier Modal on Selection */}
      <StationModal
        station={selectedStation}
        onClose={() => setSelectedStation(null)}
        onSetAsPrimaryBenchmark={(stn) => {
          setHealthStationId(stn.id);
          handleUpdateSimValues({
            temperature: stn.temperature,
            pressure: stn.pressure,
            humidity: stn.humidity
          });
        }}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
