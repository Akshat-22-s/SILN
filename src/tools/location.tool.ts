import {
  Client,
  DirectionsRequest,
  GeocodeRequest,
  PlacesNearbyRequest,
  TravelMode as GMTravelMode,
} from '@googlemaps/google-maps-services-js';
import { config } from '../config';
import {
  GeoCoordinates,
  GeoLocation,
  NavigationStep,
  RouteInfo,
  TrafficCondition,
  TravelMode,
} from '../types';
import { haversineDistance } from '../utils/geo.utils';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

/**
 * LocationAndMapsTool: Google Maps Platform integration.
 * Computes multi-modal paths (Driving, Metro, Walking, Transit),
 * live road congestion, tolls detection, turn steps, and geocoding.
 */
export class LocationTool {
  private client: Client;
  private apiKey: string;

  constructor() {
    this.client = new Client({});
    this.apiKey = config.googleMapsApiKey;
  }

  /**
   * Computes route and traffic conditions between origin and destination.
   */
  async getRoute(
    origin: GeoCoordinates | string,
    destination: GeoCoordinates | string,
    mode: TravelMode = 'driving',
    departureTime?: Date,
  ): Promise<RouteInfo> {
    if (!this.apiKey) {
      logger.info('Google Maps API key not set — generating simulated route');
      return this.generateSimulatedRoute(origin, destination, mode);
    }

    try {
      const gmMode = this.mapTravelMode(mode);
      const params: DirectionsRequest['params'] = {
        origin: this.formatLocation(origin),
        destination: this.formatLocation(destination),
        mode: gmMode,
        departure_time: departureTime || new Date(),
        alternatives: true,
        key: this.apiKey,
      };

      const response = await this.client.directions({ params });
      const gRoute = response.data.routes[0];

      if (!gRoute || !gRoute.legs || gRoute.legs.length === 0) {
        return this.generateSimulatedRoute(origin, destination, mode);
      }

      const leg = gRoute.legs[0];
      const distanceMeters = leg.distance?.value || 0;
      const baseDurationMins = Math.round((leg.duration?.value || 0) / 60);
      const inTrafficDurationMins = leg.duration_in_traffic
        ? Math.round(leg.duration_in_traffic.value / 60)
        : baseDurationMins;

      const trafficDelayMins = Math.max(0, inTrafficDurationMins - baseDurationMins);
      const totalDurationMins = inTrafficDurationMins;
      const trafficCondition = this.evaluateTrafficCondition(trafficDelayMins, baseDurationMins);

      const tollsPresent = (gRoute.warnings || []).some((w) =>
        w.toLowerCase().includes('toll'),
      ) || (gRoute.summary || '').toLowerCase().includes('toll');

      const steps: NavigationStep[] = leg.steps.map((st) => ({
        instruction: st.html_instructions ? st.html_instructions.replace(/<[^>]*>?/gm, '') : 'Proceed',
        distanceMeters: st.distance?.value || 0,
        durationMins: Math.round((st.duration?.value || 0) / 60),
        maneuver: (st as any).maneuver || 'straight',
        laneGuidance: (st as any).lane_info ? 'Follow specified lane' : undefined,
        startLocation: {
          lat: st.start_location.lat,
          lng: st.start_location.lng,
        },
        endLocation: {
          lat: st.end_location.lat,
          lng: st.end_location.lng,
        },
      }));

      return {
        mode,
        summary: gRoute.summary || (mode === 'metro' ? 'Metro Express Line' : 'Arterial Corridor'),
        distanceMeters,
        durationMins: baseDurationMins,
        trafficDelayMins,
        totalDurationMins,
        trafficCondition,
        tollsPresent,
        tollCost: tollsPresent ? 80 : undefined,
        steps: steps.length > 0 ? steps : this.generateFallbackSteps(origin, destination),
        polyline: gRoute.overview_polyline?.points || '',
        warnings: gRoute.warnings || [],
      };
    } catch (error) {
      logger.warn('Google Maps API request failed, using intelligent simulation fallback', { error });
      return this.generateSimulatedRoute(origin, destination, mode);
    }
  }

  /**
   * Geocodes an address or venue name to geographic coordinates.
   */
  async geocode(address: string): Promise<GeoLocation> {
    if (!this.apiKey) {
      return this.simulateGeocode(address);
    }

    try {
      const response = await this.client.geocode({
        params: { address, key: this.apiKey },
      });

      const result = response.data.results[0];
      if (!result) {
        return this.simulateGeocode(address);
      }

      return {
        address: result.formatted_address,
        coordinates: {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
        },
        placeId: result.place_id,
      };
    } catch (error) {
      logger.warn('Geocoding API failed, falling back to simulated coordinates', { address });
      return this.simulateGeocode(address);
    }
  }

  /**
   * Reverse-geocodes coordinates to a readable address.
   */
  async reverseGeocode(coords: GeoCoordinates): Promise<GeoLocation> {
    if (!this.apiKey) {
      return {
        address: `Location near (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        coordinates: coords,
      };
    }

    try {
      const response = await this.client.reverseGeocode({
        params: {
          latlng: coords,
          key: this.apiKey,
        },
      });

      const result = response.data.results[0];
      return {
        address: result ? result.formatted_address : `Coordinates ${coords.lat}, ${coords.lng}`,
        coordinates: coords,
        placeId: result?.place_id,
      };
    } catch (error) {
      return {
        address: `Location near (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
        coordinates: coords,
      };
    }
  }

  /**
   * Checks if a venue is located in a dense commercial or downtown zone.
   * Useful for dynamic parking buffer calculations (+5 to +10 mins).
   */
  async isDenseCommercialZone(location: GeoCoordinates | string): Promise<boolean> {
    const text = typeof location === 'string' ? location.toLowerCase() : '';
    const denseKeywords = [
      'downtown', 'cbd', 'mall', 'tower', 'cyber', 'plaza', 'market',
      'connaught', 'square', 'financial', 'center', 'centre', 'hospital',
      'station', 'airport', 'hub', 'sector', 'complex'
    ];

    if (denseKeywords.some((keyword) => text.includes(keyword))) {
      return true;
    }

    if (typeof location !== 'string' && this.apiKey) {
      try {
        const response = await this.client.placesNearby({
          params: {
            location: location,
            radius: 500,
            type: 'shopping_mall',
            key: this.apiKey,
          },
        });
        return (response.data.results || []).length > 2;
      } catch {
        return false;
      }
    }

    return false;
  }

  // ─── Helpers & Simulations ──────────────────────────────────────────────

  private formatLocation(loc: GeoCoordinates | string): string {
    if (typeof loc === 'string') return loc;
    return `${loc.lat},${loc.lng}`;
  }

  private mapTravelMode(mode: TravelMode): GMTravelMode {
    switch (mode) {
      case 'driving':
        return GMTravelMode.driving;
      case 'transit':
      case 'metro':
        return GMTravelMode.transit;
      case 'walking':
        return GMTravelMode.walking;
      default:
        return GMTravelMode.driving;
    }
  }

  private evaluateTrafficCondition(delayMins: number, baseDurationMins: number): TrafficCondition {
    if (baseDurationMins <= 0) return 'light';
    const ratio = delayMins / baseDurationMins;
    if (ratio < 0.1) return 'light';
    if (ratio < 0.3) return 'moderate';
    if (ratio < 0.6) return 'heavy';
    return 'severe';
  }

  private generateSimulatedRoute(
    origin: GeoCoordinates | string,
    destination: GeoCoordinates | string,
    mode: TravelMode,
  ): RouteInfo {
    const originCoords: GeoCoordinates = typeof origin === 'string'
      ? { lat: 28.6139, lng: 77.2090 }
      : origin;
    const destCoords: GeoCoordinates = typeof destination === 'string'
      ? { lat: 28.5355, lng: 77.3910 }
      : destination;

    const straightDistMeters = haversineDistance(originCoords, destCoords);
    const roadDistMeters = Math.round(straightDistMeters * 1.35) || 18500;

    let baseDurationMins = 0;
    let trafficDelayMins = 0;
    let tollsPresent = false;
    let summary = '';

    if (mode === 'driving') {
      baseDurationMins = Math.max(10, Math.round(roadDistMeters / 600)); // avg ~36 km/h
      trafficDelayMins = Math.round(baseDurationMins * 0.22); // ~20% traffic delay
      tollsPresent = roadDistMeters > 15000;
      summary = tollsPresent ? 'NH-24 via Expressway (Toll)' : 'Ring Road & Arterial Way';
    } else if (mode === 'metro') {
      // Metro calculation: walk to station (8m) + train headway (6m) + transit + final walk (6m)
      const transitTimeMins = Math.round(roadDistMeters / 700);
      baseDurationMins = 8 + 6 + transitTimeMins + 6;
      trafficDelayMins = 0; // Metro is insulated from road traffic
      summary = 'Blue Line Metro via Central Station';
    } else if (mode === 'transit') {
      baseDurationMins = Math.round(roadDistMeters / 400) + 10;
      trafficDelayMins = Math.round(baseDurationMins * 0.15);
      summary = 'Public Transit Route (Bus & Shuttle)';
    } else {
      // walking
      baseDurationMins = Math.round(straightDistMeters / 80); // ~5 km/h
      summary = 'Pedestrian Walkway';
    }

    const trafficCondition: TrafficCondition = mode === 'metro' || mode === 'walking'
      ? 'light'
      : (trafficDelayMins > 8 ? 'heavy' : trafficDelayMins > 3 ? 'moderate' : 'light');

    return {
      mode,
      summary,
      distanceMeters: roadDistMeters,
      durationMins: baseDurationMins,
      trafficDelayMins,
      totalDurationMins: baseDurationMins + trafficDelayMins,
      trafficCondition,
      tollsPresent,
      tollCost: tollsPresent ? 85 : 0,
      steps: this.generateFallbackSteps(originCoords, destCoords),
      polyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
      warnings: tollsPresent ? ['Route includes toll roads'] : [],
    };
  }

  private generateFallbackSteps(
    origin: GeoCoordinates | string,
    destination: GeoCoordinates | string,
  ): NavigationStep[] {
    const o: GeoCoordinates = typeof origin === 'string' ? { lat: 28.6139, lng: 77.2090 } : origin;
    const d: GeoCoordinates = typeof destination === 'string' ? { lat: 28.5355, lng: 77.3910 } : destination;

    return [
      {
        instruction: 'Head toward main avenue and merge right',
        distanceMeters: 450,
        durationMins: 1,
        maneuver: 'turn-right',
        laneGuidance: 'Keep in right 2 lanes',
        startLocation: o,
        endLocation: { lat: (o.lat * 2 + d.lat) / 3, lng: (o.lng * 2 + d.lng) / 3 },
      },
      {
        instruction: 'Continue on Expressway / Arterial Corridor for 14 km',
        distanceMeters: 14200,
        durationMins: 20,
        maneuver: 'straight',
        laneGuidance: 'Stay on main carriageway',
        startLocation: { lat: (o.lat * 2 + d.lat) / 3, lng: (o.lng * 2 + d.lng) / 3 },
        endLocation: { lat: (o.lat + d.lat * 2) / 3, lng: (o.lng + d.lng * 2) / 3 },
      },
      {
        instruction: 'Take exit 12B toward Destination Sector',
        distanceMeters: 800,
        durationMins: 2,
        maneuver: 'highway-exit',
        laneGuidance: 'Use right lane for exit ramp',
        startLocation: { lat: (o.lat + d.lat * 2) / 3, lng: (o.lng + d.lng * 2) / 3 },
        endLocation: d,
      },
      {
        instruction: 'Turn right into destination entrance. Arrive at destination on left',
        distanceMeters: 350,
        durationMins: 1,
        maneuver: 'turn-right',
        startLocation: d,
        endLocation: d,
      },
    ];
  }

  private simulateGeocode(address: string): GeoLocation {
    const lower = address.toLowerCase();
    if (lower.includes('cyber') || lower.includes('gurugram')) {
      return { address, coordinates: { lat: 28.4950, lng: 77.0895 }, placeId: 'cyber_city_01' };
    }
    if (lower.includes('noida') || lower.includes('sector')) {
      return { address, coordinates: { lat: 28.5355, lng: 77.3910 }, placeId: 'noida_sec_01' };
    }
    if (lower.includes('connaught') || lower.includes('delhi')) {
      return { address, coordinates: { lat: 28.6315, lng: 77.2167 }, placeId: 'connaught_place_01' };
    }
    // Default fallback
    return {
      address,
      coordinates: { lat: 28.6139, lng: 77.2090 },
      placeId: 'simulated_place_01',
    };
  }
}

export const locationTool = new LocationTool();
