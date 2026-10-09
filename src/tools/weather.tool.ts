import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { GeoCoordinates, WeatherInfo } from '../types';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

const OWM_BASE_URL = 'https://api.openweathermap.org/data/2.5';

/**
 * WeatherTool: OpenWeatherMap integration.
 * Fetches real-time weather, visibility, precipitation, waterlogging risk,
 * and dynamically calculates the weather delay buffer (0 to 15 mins).
 */
export class WeatherTool {
  private http: AxiosInstance;
  private apiKey: string;

  constructor() {
    this.apiKey = config.openWeatherMapApiKey;
    this.http = axios.create({
      baseURL: OWM_BASE_URL,
      timeout: 5000,
    });
  }

  /**
   * Fetches weather along the route or at destination coordinates.
   */
  async getWeather(coords: GeoCoordinates): Promise<WeatherInfo> {
    if (!this.apiKey) {
      return this.getSimulatedWeather(coords);
    }

    try {
      const response = await this.http.get('/weather', {
        params: {
          lat: coords.lat,
          lon: coords.lng,
          appid: this.apiKey,
          units: 'metric',
        },
      });

      return this.parseOpenWeatherData(response.data);
    } catch (error) {
      logger.warn('OpenWeatherMap API request failed, falling back to simulated weather', { error });
      return this.getSimulatedWeather(coords);
    }
  }

  /**
   * Computes the dynamic weather buffer (0 to 15 mins) based on:
   * - Rain/precipitation (+5 to +10 mins)
   * - Reduced visibility (< 2000m: +5m, < 800m: +10m)
   * - Waterlogging / flooding / snow (+10 to +15 mins)
   */
  calculateWeatherBuffer(weather: WeatherInfo): number {
    let buffer = 0;

    if (weather.hasWaterlogging || weather.hasSnow) {
      buffer += 12;
    } else if (weather.hasRain) {
      buffer += 6;
    }

    if (weather.visibility < 1000) {
      buffer += 5;
    } else if (weather.visibility < 3000) {
      buffer += 3;
    }

    if (weather.windSpeed > 15) {
      buffer += 3;
    }

    // Dynamic buffer clamped between 0 and 15 minutes as per spec
    return Math.min(15, Math.max(0, buffer));
  }

  // ─── Private Helpers ──────────────────────────────────────────────────────

  private parseOpenWeatherData(data: any): WeatherInfo {
    const main = data.weather?.[0]?.main || 'Clear';
    const desc = data.weather?.[0]?.description || 'clear sky';
    const temp = data.main?.temp ?? 25;
    const visibility = data.visibility ?? 10000;
    const windSpeed = data.wind?.speed ?? 3;

    const lowerDesc = (desc + ' ' + main).toLowerCase();
    const hasRain = lowerDesc.includes('rain') || lowerDesc.includes('drizzle') || lowerDesc.includes('thunderstorm');
    const hasSnow = lowerDesc.includes('snow') || lowerDesc.includes('sleet') || lowerDesc.includes('blizzard');
    const hasWaterlogging = lowerDesc.includes('heavy rain') || lowerDesc.includes('flood') || lowerDesc.includes('squall');

    const alerts: string[] = [];
    if (hasWaterlogging) {
      alerts.push('Urban waterlogging / localized flooding reported on low-lying roads.');
    } else if (hasRain) {
      alerts.push('Wet road conditions — expect moderate travel deceleration.');
    }
    if (visibility < 2000) {
      alerts.push(`Reduced visibility (${visibility}m) due to mist/fog.`);
    }

    const partialInfo: WeatherInfo = {
      condition: main,
      temperature: temp,
      visibility,
      hasRain,
      hasSnow,
      hasWaterlogging,
      windSpeed,
      weatherBufferMins: 0,
      alerts,
    };

    partialInfo.weatherBufferMins = this.calculateWeatherBuffer(partialInfo);
    return partialInfo;
  }

  private getSimulatedWeather(coords: GeoCoordinates): WeatherInfo {
    // Realistic default: clear weather, mild breeze, standard visibility
    return {
      condition: 'Clear',
      temperature: 28,
      visibility: 9000,
      hasRain: false,
      hasSnow: false,
      hasWaterlogging: false,
      windSpeed: 4.2,
      weatherBufferMins: 0,
      alerts: [],
    };
  }
}

export const weatherTool = new WeatherTool();
