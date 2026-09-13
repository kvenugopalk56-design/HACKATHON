import { WeatherStation, SensorHealthMetrics, AlertItem, AnomalyDetectionResult } from '../types';
import { anomalyDetector } from './anomalyDetector';
import { telemetryEngine } from './telemetryEngine';

// Representative real stations across the globe
const INITIAL_FEATURED_STATIONS: WeatherStation[] = [
  {
    id: 'AWS-047',
    name: 'Metropolitan Core Observatory (Primary)',
    lat: 40.7128,
    lng: -74.006,
    elevation: 32,
    region: 'North America / Eastern Seaboard',
    status: 'healthy',
    temperature: 28.6,
    pressure: 1012.4,
    humidity: 72,
    healthScore: 94,
    lastUpdated: 'Just now',
    activeAlerts: 0,
    anomalyScore: 4.2
  },
  {
    id: 'AWS-001',
    name: 'Alpine High-Altitude Observatory',
    lat: 46.5475,
    lng: 7.9854,
    elevation: 3571,
    region: 'Central Europe / Alps',
    status: 'healthy',
    temperature: -3.2,
    pressure: 865.0,
    humidity: 84,
    healthScore: 98,
    lastUpdated: '12s ago',
    activeAlerts: 0,
    anomalyScore: 2.1
  },
  {
    id: 'AWS-017',
    name: 'Pacific Coastal Marine Station',
    lat: 47.6062,
    lng: -122.3321,
    elevation: 45,
    region: 'North America / Pacific Northwest',
    status: 'healthy',
    temperature: 18.4,
    pressure: 1018.9,
    humidity: 88,
    healthScore: 96,
    lastUpdated: '25s ago',
    activeAlerts: 0,
    anomalyScore: 5.4
  },
  {
    id: 'AWS-103',
    name: 'Desert Basin Arid Research',
    lat: 24.7136,
    lng: 46.6753,
    elevation: 612,
    region: 'Middle East / Arabian Plateau',
    status: 'warning',
    temperature: 42.1,
    pressure: 1004.2,
    humidity: 14,
    healthScore: 82,
    lastUpdated: '1m ago',
    activeAlerts: 1,
    anomalyScore: 58.4
  },
  {
    id: 'AWS-201',
    name: 'Equatorial Rainforest Biosphere',
    lat: -3.119,
    lng: -60.0217,
    elevation: 80,
    region: 'South America / Amazon Basin',
    status: 'warning',
    temperature: 31.8,
    pressure: 1009.5,
    humidity: 94,
    healthScore: 78,
    lastUpdated: '45s ago',
    activeAlerts: 1,
    anomalyScore: 61.2
  },
  {
    id: 'AWS-248',
    name: 'Arctic Permafrost Monitoring',
    lat: 78.2232,
    lng: 15.6267,
    elevation: 120,
    region: 'Arctic / Svalbard',
    status: 'critical',
    temperature: -14.6,
    pressure: 992.3,
    humidity: 92,
    healthScore: 61,
    lastUpdated: '2m ago',
    activeAlerts: 2,
    anomalyScore: 89.7
  }
];

// Generate the remaining 242 stations procedurally to reach 248 total
function generateGlobalStations(): WeatherStation[] {
  const stations: WeatherStation[] = [...INITIAL_FEATURED_STATIONS];
  const worldCities = [
    { name: 'Tokyo Bay AWS', lat: 35.6762, lng: 139.6503, region: 'East Asia', elev: 12 },
    { name: 'Sydney Harbour AWS', lat: -33.8688, lng: 151.2093, region: 'Oceania', elev: 20 },
    { name: 'Singapore Changi AWS', lat: 1.3521, lng: 103.8198, region: 'Southeast Asia', elev: 15 },
    { name: 'Reykjavik Geothermal AWS', lat: 64.1466, lng: -21.9426, region: 'North Atlantic', elev: 28 },
    { name: 'Cairo Nile AWS', lat: 30.0444, lng: 31.2357, region: 'North Africa', elev: 45 },
    { name: 'Nairobi Rift AWS', lat: -1.2921, lng: 36.8219, region: 'East Africa', elev: 1680 },
    { name: 'Mumbai Coast AWS', lat: 19.076, lng: 72.8777, region: 'South Asia', elev: 14 },
    { name: 'São Paulo Serra AWS', lat: -23.5505, lng: -46.6333, region: 'South America', elev: 760 },
    { name: 'London Greenwich AWS', lat: 51.5074, lng: -0.1278, region: 'Western Europe', elev: 35 },
    { name: 'Cape Town Point AWS', lat: -33.9249, lng: 18.4241, region: 'Southern Africa', elev: 50 },
    { name: 'Honolulu Pacific AWS', lat: 21.3069, lng: -157.8583, region: 'Central Pacific', elev: 8 },
    { name: 'Santiago Andes AWS', lat: -33.4489, lng: -70.6693, region: 'South America', elev: 570 },
  ];

  let stationIndex = 7;
  // Distribute across regions to hit 248 stations (231 healthy, 11 warning, 6 critical)
  // Currently we have 6 stations: 3 healthy, 2 warning, 1 critical
  // We need 228 more healthy, 9 more warning, 5 more critical
  let neededWarning = 9;
  let neededCritical = 5;

  for (let i = 0; i < 242; i++) {
    const city = worldCities[i % worldCities.length];
    // scatter jitter around city coords
    const lat = Math.max(-80, Math.min(80, city.lat + (Math.sin(i * 13) * 12)));
    const lng = ((city.lng + (Math.cos(i * 17) * 25) + 540) % 360) - 180;
    
    let status: WeatherStation['status'] = 'healthy';
    let anomalyScore = Math.round((Math.random() * 18) * 10) / 10;
    let healthScore = Math.round(90 + Math.random() * 9);
    let activeAlerts = 0;

    if (neededCritical > 0 && (i % 48 === 0 || i === 240)) {
      status = 'critical';
      anomalyScore = Math.round((86 + Math.random() * 12) * 10) / 10;
      healthScore = Math.round(55 + Math.random() * 15);
      activeAlerts = 2;
      neededCritical--;
    } else if (neededWarning > 0 && (i % 26 === 0 || i === 238)) {
      status = 'warning';
      anomalyScore = Math.round((52 + Math.random() * 25) * 10) / 10;
      healthScore = Math.round(72 + Math.random() * 12);
      activeAlerts = 1;
      neededWarning--;
    }

    const temp = Number((20.0 + Math.sin(lat * 0.05) * 15 + (Math.random() - 0.5) * 4).toFixed(1));
    const press = Number((1013.2 - (city.elev / 100) + (Math.random() - 0.5) * 3).toFixed(1));
    const hum = Math.round(Math.max(15, Math.min(98, 65 - (temp - 20) * 1.5 + (Math.random() - 0.5) * 10)));

    stations.push({
      id: `AWS-${String(stationIndex).padStart(3, '0')}`,
      name: `${city.region} Node #${stationIndex}`,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      elevation: city.elev + (i % 10) * 20,
      region: city.region,
      status,
      temperature: temp,
      pressure: press,
      humidity: hum,
      healthScore,
      lastUpdated: `${(i % 50) + 1}s ago`,
      activeAlerts,
      anomalyScore
    });

    stationIndex++;
  }

  return stations;
}

const GLOBAL_STATIONS: WeatherStation[] = generateGlobalStations();

const INITIAL_ALERTS: AlertItem[] = [
  {
    id: 'ALT-1092',
    stationId: 'AWS-248',
    stationName: 'Arctic Permafrost Monitoring',
    timestamp: '2 mins ago',
    severity: 'CRITICAL',
    message: 'Extreme temperature deviation detected (-14.6°C vs historical norm -4.2°C; probable RTD drift)',
    confidence: 0.992,
    anomalyType: 'spike',
    acknowledged: false,
    resolved: false
  },
  {
    id: 'ALT-1089',
    stationId: 'AWS-103',
    stationName: 'Desert Basin Arid Research',
    timestamp: '14 mins ago',
    severity: 'WARNING',
    message: 'Humidity sensor drift suspected: relative humidity saturation divergence',
    confidence: 0.916,
    anomalyType: 'calibration_drift',
    acknowledged: false,
    resolved: false
  },
  {
    id: 'ALT-1084',
    stationId: 'AWS-201',
    stationName: 'Equatorial Rainforest Biosphere',
    timestamp: '32 mins ago',
    severity: 'NOTICE',
    message: 'Communication delay detected: packet transmission jitter exceeding 450ms threshold',
    confidence: 0.873,
    anomalyType: 'comm_failure',
    acknowledged: true,
    resolved: false
  }
];

class StationApiService {
  private stations: WeatherStation[] = GLOBAL_STATIONS;
  private alerts: AlertItem[] = INITIAL_ALERTS;
  private backendUrl: string | null = null;

  /**
   * Configure backend URL if connecting to a real FastAPI ML service
   */
  public connectFastApiBackend(url: string) {
    this.backendUrl = url;
    console.info('[SKYGUARD API] Configured FastAPI backend target:', url);
  }

  public async getStations(): Promise<WeatherStation[]> {
    if (this.backendUrl) {
      try {
        const res = await fetch(`${this.backendUrl}/api/v1/stations`);
        if (res.ok) return await res.json();
      } catch (err) {
        console.warn('[SKYGUARD API] Remote FastAPI unreachable, using mock stream:', err);
      }
    }
    return [...this.stations];
  }

  public async getStationById(id: string): Promise<WeatherStation | undefined> {
    return this.stations.find(s => s.id === id);
  }

  public async getAlerts(): Promise<AlertItem[]> {
    return [...this.alerts];
  }

  public async acknowledgeAlert(id: string): Promise<boolean> {
    const alert = this.alerts.find(a => a.id === id);
    if (alert) {
      alert.acknowledged = true;
      return true;
    }
    return false;
  }

  public async resolveAlert(id: string): Promise<boolean> {
    const alert = this.alerts.find(a => a.id === id);
    if (alert) {
      alert.resolved = true;
      return true;
    }
    return false;
  }

  public async addInjectedAlert(alert: Omit<AlertItem, 'id' | 'timestamp' | 'acknowledged' | 'resolved'>): Promise<AlertItem> {
    const newAlert: AlertItem = {
      ...alert,
      id: `ALT-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: 'Just now',
      acknowledged: false,
      resolved: false
    };
    this.alerts = [newAlert, ...this.alerts];
    return newAlert;
  }

  public getSensorHealth(stationId: string = 'AWS-047'): SensorHealthMetrics {
    return {
      stationId,
      overallHealth: 94,
      temperatureSensor: 97,
      pressureSensor: 92,
      humiditySensor: 94,
      communication: 98,
      powerSystem: 96,
      maintenanceRisk: 'LOW',
      estimatedDegradationPerMonth: 3.2,
      recommendedInspectionDays: 27,
      calibrationDueDays: 142
    };
  }

  public getNetworkMetrics() {
    const total = this.stations.length;
    const healthy = this.stations.filter(s => s.status === 'healthy').length;
    const warning = this.stations.filter(s => s.status === 'warning').length;
    const critical = this.stations.filter(s => s.status === 'critical').length;
    return { total, healthy, warning, critical };
  }

  public detectAnomaly(temperature: number, pressure: number, humidity: number): AnomalyDetectionResult {
    return anomalyDetector.evaluate({ temperature, pressure, humidity });
  }
}

export const stationService = new StationApiService();
