export type StationStatus = 'healthy' | 'warning' | 'critical';

export type AnomalySeverity = 'NORMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type AnomalyType = 
  | 'none'
  | 'spike'
  | 'frozen_value'
  | 'comm_failure'
  | 'calibration_drift'
  | 'multivariate_inconsistency'
  | 'genuine_weather_event';

export interface WeatherStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  elevation: number;
  region: string;
  status: StationStatus;
  temperature: number; // °C
  pressure: number;    // hPa
  humidity: number;    // %
  healthScore: number; // 0-100%
  lastUpdated: string;
  activeAlerts: number;
  anomalyScore: number; // 0-100
}

export interface TelemetryReading {
  timestamp: string;
  temperature: number;
  pressure: number;
  humidity: number;
  dewPoint?: number;
  windSpeed?: number;
  batteryLevel?: number;
  signalQuality?: number;
}

export interface FeatureAttribution {
  temperatureDeviation: number;
  temporalInconsistency: number;
  humidityRelationship: number;
  pressureRelationship: number;
  spatialInconsistency: number;
}

export interface AnomalyDetectionResult {
  isAnomaly: boolean;
  anomalyScore: number; // 0-100%
  severity: AnomalySeverity;
  anomalyType: AnomalyType;
  confidence: number;   // 0.0 - 1.0 (e.g. 0.992 = 99.2%)
  rootCause: string;
  observed: {
    temperature: number;
    pressure: number;
    humidity: number;
  };
  corrected: {
    temperature: number;
    pressure: number;
    humidity: number;
  };
  featureAttribution: FeatureAttribution;
  detailedExplanation: string;
  maintenanceRecommendation: string;
  timestamp: string;
}

export interface SensorHealthMetrics {
  stationId: string;
  overallHealth: number;
  temperatureSensor: number;
  pressureSensor: number;
  humiditySensor: number;
  communication: number;
  powerSystem: number;
  maintenanceRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  estimatedDegradationPerMonth: number; // %
  recommendedInspectionDays: number;
  calibrationDueDays: number;
}

export interface AlertItem {
  id: string;
  stationId: string;
  stationName: string;
  timestamp: string;
  severity: 'CRITICAL' | 'WARNING' | 'NOTICE';
  message: string;
  confidence: number;
  anomalyType: AnomalyType;
  acknowledged: boolean;
  resolved: boolean;
}

export interface ModelSpecification {
  id: string;
  name: string;
  architecture: string;
  role: string;
  inferenceLatency: string;
  memoryFootprint: string;
  edgeDeployable: boolean;
  description: string;
  strengths: string[];
  status: 'Evaluated Candidate' | 'Edge Embedded' | 'Cloud Baseline';
}

export interface TimeSeriesPoint {
  time: string;
  timestamp: number;
  actualTemp: number;
  expectedMinTemp: number;
  expectedMaxTemp: number;
  movingAverageTemp: number;
  actualPressure: number;
  expectedMinPressure: number;
  expectedMaxPressure: number;
  actualHumidity: number;
  isAnomaly?: boolean;
  anomalySeverity?: AnomalySeverity;
}
