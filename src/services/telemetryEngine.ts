import { TimeSeriesPoint } from '../types';

/**
 * Calculates psychrometric dew point from temperature (°C) and relative humidity (%)
 * Magnus-Tetens approximation
 */
export function calculateDewPoint(temp: number, humidity: number): number {
  const a = 17.27;
  const b = 237.7;
  const alpha = ((a * temp) / (b + temp)) + Math.log(Math.max(1, Math.min(100, humidity)) / 100);
  return Number(((b * alpha) / (a - alpha)).toFixed(1));
}

/**
 * Generates continuous, physically consistent atmospheric telemetry stream
 */
export class AtmosphericSimulationEngine {
  private baseTemp = 28.6;
  private basePressure = 1012.4;
  private baseHumidity = 72.0;
  
  private currentTemp = 28.6;
  private currentPressure = 1012.4;
  private currentHumidity = 72.0;

  private tempVelocity = 0.05;
  private pressureVelocity = -0.02;

  /**
   * Generates the next realistic step in the live time series
   */
  public nextTick(injectedAnomaly?: { temp?: number; pressure?: number; humidity?: number }): {
    temperature: number;
    pressure: number;
    humidity: number;
    dewPoint: number;
    timestamp: string;
  } {
    if (injectedAnomaly) {
      if (injectedAnomaly.temp !== undefined) this.currentTemp = injectedAnomaly.temp;
      if (injectedAnomaly.pressure !== undefined) this.currentPressure = injectedAnomaly.pressure;
      if (injectedAnomaly.humidity !== undefined) this.currentHumidity = injectedAnomaly.humidity;
    } else {
      // Natural thermal inertia
      const hour = new Date().getHours() + (new Date().getMinutes() / 60);
      // Diurnal cycle component: coolest at 6am (hour 6), peak at 3pm (hour 15)
      const diurnalTarget = this.baseTemp + 4.5 * Math.sin(((hour - 9) * Math.PI) / 12);
      
      this.tempVelocity = this.tempVelocity * 0.8 + (diurnalTarget - this.currentTemp) * 0.05 + (Math.random() - 0.5) * 0.08;
      this.currentTemp += this.tempVelocity;
      this.currentTemp = Math.round(this.currentTemp * 10) / 10;

      // Barometric micro-trend (synoptic weather drift)
      this.pressureVelocity = this.pressureVelocity * 0.95 + (Math.random() - 0.5) * 0.04;
      this.currentPressure += this.pressureVelocity;
      // Keep within realistic synoptic bounds
      if (this.currentPressure < 995) this.currentPressure += 0.1;
      if (this.currentPressure > 1030) this.currentPressure -= 0.1;
      this.currentPressure = Math.round(this.currentPressure * 10) / 10;

      // Relative humidity naturally anti-correlated with temperature (saturation vapor pressure physics)
      const targetHumidity = Math.max(20, Math.min(95, this.baseHumidity - (this.currentTemp - this.baseTemp) * 2.8 + (Math.random() - 0.5) * 1.5));
      this.currentHumidity = Math.round((this.currentHumidity * 0.85 + targetHumidity * 0.15) * 10) / 10;
    }

    return {
      temperature: Number(this.currentTemp.toFixed(1)),
      pressure: Number(this.currentPressure.toFixed(1)),
      humidity: Math.round(Math.max(5, Math.min(100, this.currentHumidity))),
      dewPoint: calculateDewPoint(this.currentTemp, this.currentHumidity),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Generates time-series historical data for 24h, 7d, 30d, or seasonal views
   */
  public generateTimeSeriesData(range: '24h' | '7d' | '30d' | 'seasonal'): TimeSeriesPoint[] {
    const points: TimeSeriesPoint[] = [];
    const now = Date.now();

    if (range === '24h') {
      const stepMs = 30 * 60 * 1000; // 30-min intervals (48 points)
      for (let i = 48; i >= 0; i--) {
        const timestamp = now - i * stepMs;
        const date = new Date(timestamp);
        const hour = date.getHours() + date.getMinutes() / 60;
        
        // Solar diurnal cycle
        const expectedMid = 25.0 + 5.0 * Math.sin(((hour - 9) * Math.PI) / 12);
        const expectedMin = expectedMid - 2.0;
        const expectedMax = expectedMid + 2.0;
        
        // Actual reading with minor noise
        let actual = expectedMid + (Math.sin(i * 0.5) * 0.8) + (Math.random() - 0.5) * 0.6;
        let isAnomaly = false;
        let anomalySeverity: TimeSeriesPoint['anomalySeverity'] = undefined;

        // Injected sample historical anomaly around 14 hours ago
        if (i === 28) {
          actual = expectedMax + 8.4; // spike
          isAnomaly = true;
          anomalySeverity = 'CRITICAL';
        } else if (i === 12) {
          actual = expectedMin - 4.2; // cold dip
          isAnomaly = true;
          anomalySeverity = 'WARNING' as any;
        }

        const expPressMid = 1013.0 - Math.sin((hour * Math.PI) / 6) * 1.5;
        const actualPressure = expPressMid + (Math.random() - 0.5) * 0.8;
        const actualHumidity = Math.max(30, Math.min(95, 75 - (actual - 25) * 3 + (Math.random() - 0.5) * 3));

        points.push({
          time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp,
          actualTemp: Number(actual.toFixed(1)),
          expectedMinTemp: Number(expectedMin.toFixed(1)),
          expectedMaxTemp: Number(expectedMax.toFixed(1)),
          movingAverageTemp: Number(expectedMid.toFixed(1)),
          actualPressure: Number(actualPressure.toFixed(1)),
          expectedMinPressure: Number((expPressMid - 3).toFixed(1)),
          expectedMaxPressure: Number((expPressMid + 3).toFixed(1)),
          actualHumidity: Math.round(actualHumidity),
          isAnomaly,
          anomalySeverity
        });
      }
    } else if (range === '7d') {
      const stepMs = 4 * 3600 * 1000; // 4-hour intervals (42 points)
      for (let i = 42; i >= 0; i--) {
        const timestamp = now - i * stepMs;
        const date = new Date(timestamp);
        const dayProgress = (date.getTime() / (24 * 3600 * 1000)) % 1;
        const hour = dayProgress * 24;

        const synopticWave = Math.sin(i * 0.2) * 3.5;
        const expectedMid = 24.5 + synopticWave + 4.0 * Math.sin(((hour - 9) * Math.PI) / 12);
        const expectedMin = expectedMid - 2.8;
        const expectedMax = expectedMid + 2.8;

        let actual = expectedMid + (Math.random() - 0.5) * 1.2;
        let isAnomaly = false;
        let anomalySeverity: TimeSeriesPoint['anomalySeverity'] = undefined;

        if (i === 18) {
          actual = expectedMax + 9.8;
          isAnomaly = true;
          anomalySeverity = 'CRITICAL';
        }

        const expPressMid = 1014.0 - synopticWave * 2.0;
        const actualPressure = expPressMid + (Math.random() - 0.5) * 1.5;
        const actualHumidity = Math.max(25, Math.min(98, 70 - (actual - 24) * 2.5));

        points.push({
          time: `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:00`,
          timestamp,
          actualTemp: Number(actual.toFixed(1)),
          expectedMinTemp: Number(expectedMin.toFixed(1)),
          expectedMaxTemp: Number(expectedMax.toFixed(1)),
          movingAverageTemp: Number(expectedMid.toFixed(1)),
          actualPressure: Number(actualPressure.toFixed(1)),
          expectedMinPressure: Number((expPressMid - 4).toFixed(1)),
          expectedMaxPressure: Number((expPressMid + 4).toFixed(1)),
          actualHumidity: Math.round(actualHumidity),
          isAnomaly,
          anomalySeverity
        });
      }
    } else if (range === '30d') {
      const stepMs = 24 * 3600 * 1000; // Daily points (30 points)
      for (let i = 30; i >= 0; i--) {
        const timestamp = now - i * stepMs;
        const date = new Date(timestamp);
        const seasonalTrend = Math.sin((i / 30) * Math.PI * 0.5) * 2.0;
        const expectedMid = 26.0 - seasonalTrend;
        const expectedMin = expectedMid - 3.5;
        const expectedMax = expectedMid + 3.5;

        let actual = expectedMid + (Math.random() - 0.5) * 2.2;
        let isAnomaly = false;
        let anomalySeverity: TimeSeriesPoint['anomalySeverity'] = undefined;

        if (i === 11) {
          actual = expectedMax + 7.5;
          isAnomaly = true;
          anomalySeverity = 'HIGH';
        }

        const expPressMid = 1013.0 + Math.sin(i * 0.4) * 4.0;
        const actualPressure = expPressMid + (Math.random() - 0.5) * 2.0;
        const actualHumidity = Math.max(35, Math.min(90, 68 + (Math.random() - 0.5) * 8));

        points.push({
          time: `${date.getMonth() + 1}/${date.getDate()}`,
          timestamp,
          actualTemp: Number(actual.toFixed(1)),
          expectedMinTemp: Number(expectedMin.toFixed(1)),
          expectedMaxTemp: Number(expectedMax.toFixed(1)),
          movingAverageTemp: Number(expectedMid.toFixed(1)),
          actualPressure: Number(actualPressure.toFixed(1)),
          expectedMinPressure: Number((expPressMid - 5).toFixed(1)),
          expectedMaxPressure: Number((expPressMid + 5).toFixed(1)),
          actualHumidity: Math.round(actualHumidity),
          isAnomaly,
          anomalySeverity
        });
      }
    } else {
      // Seasonal: 12 months climatology
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      for (let m = 0; m < 12; m++) {
        const expectedMid = 18.0 + 12.0 * Math.sin(((m - 3) * Math.PI) / 6);
        const expectedMin = expectedMid - 4.5;
        const expectedMax = expectedMid + 4.5;
        const actual = expectedMid + (Math.random() - 0.5) * 1.8;
        const expPressMid = 1016.0 - Math.sin((m * Math.PI) / 6) * 3.5;

        points.push({
          time: months[m],
          timestamp: now - (11 - m) * 30 * 24 * 3600 * 1000,
          actualTemp: Number(actual.toFixed(1)),
          expectedMinTemp: Number(expectedMin.toFixed(1)),
          expectedMaxTemp: Number(expectedMax.toFixed(1)),
          movingAverageTemp: Number(expectedMid.toFixed(1)),
          actualPressure: Number(expPressMid.toFixed(1)),
          expectedMinPressure: Number((expPressMid - 6).toFixed(1)),
          expectedMaxPressure: Number((expPressMid + 6).toFixed(1)),
          actualHumidity: Math.round(65 + Math.sin(m * 0.5) * 15),
          isAnomaly: m === 7, // August extreme heat wave
          anomalySeverity: m === 7 ? 'HIGH' : undefined
        });
      }
    }

    return points;
  }
}

export const telemetryEngine = new AtmosphericSimulationEngine();
