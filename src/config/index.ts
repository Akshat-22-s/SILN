import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/** Application configuration loaded from environment variables */
export interface AppConfig {
  port: number;
  nodeEnv: string;
  googleMapsApiKey: string;
  googleCalendarClientId: string;
  googleCalendarClientSecret: string;
  googleCalendarRedirectUri: string;
  openWeatherMapApiKey: string;
  logLevel: string;
}

/**
 * Loads and validates required environment variables.
 * Throws on missing required values in production.
 */
function loadConfig(): AppConfig {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const isProduction = nodeEnv === 'production';

  const config: AppConfig = {
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv,
    googleMapsApiKey: requireEnv('GOOGLE_MAPS_API_KEY', isProduction),
    googleCalendarClientId: requireEnv('GOOGLE_CALENDAR_CLIENT_ID', isProduction),
    googleCalendarClientSecret: requireEnv('GOOGLE_CALENDAR_CLIENT_SECRET', isProduction),
    googleCalendarRedirectUri: process.env.GOOGLE_CALENDAR_REDIRECT_URI || 'http://localhost:3000/auth/google/callback',
    openWeatherMapApiKey: requireEnv('OPENWEATHERMAP_API_KEY', isProduction),
    logLevel: process.env.LOG_LEVEL || 'debug',
  };

  return config;
}

/**
 * Returns the env var value, or throws in production if missing.
 * In development, returns empty string with a console warning.
 */
function requireEnv(key: string, strict: boolean): string {
  const value = process.env[key];
  if (!value) {
    if (strict) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    console.warn(`[config] WARNING: Missing env var ${key} — using empty placeholder`);
    return '';
  }
  return value;
}

/** Singleton config instance */
export const config: AppConfig = loadConfig();

export default config;
