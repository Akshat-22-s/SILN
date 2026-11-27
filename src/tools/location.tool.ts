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
    const routes = await this.getRoutes(origin, destination, mode, departureTime);
    return routes[0] || this.generateSimulatedRoute(origin, destination, mode);
  }

  /**
   * Computes multiple alternative routes (Fastest, Toll-Free, Eco / Transit).
   */
  async getRoutes(
    origin: GeoCoordinates | string,
    destination: GeoCoordinates | string,
    mode: TravelMode = 'driving',
    departureTime?: Date,
  ): Promise<RouteInfo[]> {
    if (!this.apiKey) {
      logger.info('Google Maps API key not set — generating simulated alternative routes');
      return this.generateSimulatedRoutes(origin, destination, mode);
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
      const gRoutes = response.data.routes;

      if (!gRoutes || gRoutes.length === 0) {
        return this.generateSimulatedRoutes(origin, destination, mode);
      }

      return gRoutes.map((gRoute, idx) => {
        const leg = gRoute.legs[0];
        const distanceMeters = leg?.distance?.value || 0;
        const baseDurationMins = Math.round((leg?.duration?.value || 0) / 60);
        const inTrafficDurationMins = leg?.duration_in_traffic
          ? Math.round(leg.duration_in_traffic.value / 60)
          : baseDurationMins;

        const trafficDelayMins = Math.max(0, inTrafficDurationMins - baseDurationMins);
        const totalDurationMins = inTrafficDurationMins;
        const trafficCondition = this.evaluateTrafficCondition(trafficDelayMins, baseDurationMins);

        const tollsPresent = (gRoute.warnings || []).some((w) =>
          w.toLowerCase().includes('toll'),
        ) || (gRoute.summary || '').toLowerCase().includes('toll');

        const steps: NavigationStep[] = (leg?.steps || []).map((st) => ({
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

        let routeSummary = gRoute.summary;
        if (!routeSummary) {
          routeSummary = idx === 0
            ? (tollsPresent ? 'Expressway (Toll)' : 'Main Corridor')
            : (idx === 1 ? 'Alternate Arterial' : 'Secondary By-pass');
        }

        return {
          mode,
          summary: routeSummary,
          distanceMeters,
          durationMins: baseDurationMins,
          trafficDelayMins,
          totalDurationMins,
          trafficCondition,
          tollsPresent,
          tollCost: tollsPresent ? 80 : 0,
          steps: steps.length > 0 ? steps : this.generateFallbackSteps(origin, destination),
          polyline: gRoute.overview_polyline?.points || '',
          warnings: gRoute.warnings || [],
        };
      });
    } catch (error) {
      logger.warn('Google Maps API request failed, using intelligent simulation fallback', { error });
      return this.generateSimulatedRoutes(origin, destination, mode);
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
    const routes = this.generateSimulatedRoutes(origin, destination, mode);
    return routes[0];
  }

  private generateSimulatedRoutes(
    origin: GeoCoordinates | string,
    destination: GeoCoordinates | string,
    mode: TravelMode,
  ): RouteInfo[] {
    const originCoords: GeoCoordinates = typeof origin === 'string'
      ? { lat: 28.6139, lng: 77.2090 }
      : origin;
    const destCoords: GeoCoordinates = typeof destination === 'string'
      ? { lat: 28.5355, lng: 77.3910 }
      : destination;

    const straightDistMeters = haversineDistance(originCoords, destCoords);
    const roadDistMeters = Math.round(straightDistMeters * 1.35) || 18500;

    if (mode === 'driving') {
      const baseDurationMins = Math.max(12, Math.round(roadDistMeters / 600)); // avg ~36 km/h
      const trafficDelayMins = Math.max(4, Math.round(baseDurationMins * 0.22));

      const r1: RouteInfo = {
        mode: 'driving',
        summary: 'NH-24 via Expressway (Toll)',
        distanceMeters: roadDistMeters,
        durationMins: baseDurationMins,
        trafficDelayMins,
        totalDurationMins: baseDurationMins + trafficDelayMins,
        trafficCondition: trafficDelayMins > 8 ? 'heavy' : 'moderate',
        tollsPresent: true,
        tollCost: 85,
        steps: this.generateFallbackSteps(originCoords, destCoords),
        polyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
        warnings: ['Fastest highway corridor (Toll plaza present)'],
      };

      const r2Duration = baseDurationMins + 7;
      const r2Delay = Math.max(2, Math.round(trafficDelayMins * 0.6));
      const r2: RouteInfo = {
        mode: 'driving',
        summary: 'Outer Ring Road & Central Arterial (Toll-Free)',
        distanceMeters: roadDistMeters + 2800,
        durationMins: r2Duration,
        trafficDelayMins: r2Delay,
        totalDurationMins: r2Duration + r2Delay,
        trafficCondition: 'moderate',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Head north on Ring Road Arterial toward Outer Bypass',
            distanceMeters: 800,
            durationMins: 2,
            maneuver: 'straight',
            laneGuidance: 'Stay in left 2 lanes to avoid toll plaza',
            startLocation: originCoords,
            endLocation: { lat: originCoords.lat + 0.01, lng: originCoords.lng + 0.01 },
          },
          {
            instruction: 'Continue on Outer Ring Road for 18 km',
            distanceMeters: 18000,
            durationMins: 25,
            maneuver: 'straight',
            startLocation: { lat: originCoords.lat + 0.01, lng: originCoords.lng + 0.01 },
            endLocation: { lat: destCoords.lat - 0.01, lng: destCoords.lng - 0.01 },
          },
          {
            instruction: 'Turn right at City Interchange into destination corridor',
            distanceMeters: 1200,
            durationMins: 3,
            maneuver: 'turn-right',
            startLocation: { lat: destCoords.lat - 0.01, lng: destCoords.lng - 0.01 },
            endLocation: destCoords,
          },
        ],
        polyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
        warnings: ['Toll-free route (+7m travel time)'],
      };

      const r3Duration = baseDurationMins + 4;
      const r3Delay = Math.max(1, Math.round(trafficDelayMins * 0.4));
      const r3: RouteInfo = {
        mode: 'driving',
        summary: 'Green Corridor via Southern By-pass',
        distanceMeters: roadDistMeters + 1200,
        durationMins: r3Duration,
        trafficDelayMins: r3Delay,
        totalDurationMins: r3Duration + r3Delay,
        trafficCondition: 'light',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Merge south onto Green Boulevard Corridor',
            distanceMeters: 600,
            durationMins: 1,
            maneuver: 'turn-left',
            laneGuidance: 'Keep steady speed along green wave corridor',
            startLocation: originCoords,
            endLocation: { lat: originCoords.lat - 0.01, lng: originCoords.lng + 0.01 },
          },
          {
            instruction: 'Follow Southern By-pass uninterrupted for 16 km',
            distanceMeters: 16000,
            durationMins: 22,
            maneuver: 'straight',
            startLocation: { lat: originCoords.lat - 0.01, lng: originCoords.lng + 0.01 },
            endLocation: destCoords,
          },
        ],
        polyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
        warnings: ['Eco-friendly route with steady flow and fewer signals'],
      };

      return [r1, r2, r3];
    }

    if (mode === 'metro') {
      const transitTimeMins = Math.round(roadDistMeters / 700);
      const totalMins = 8 + 4 + transitTimeMins + 6;

      const m1: RouteInfo = {
        mode: 'metro',
        summary: 'Blue Line Metro via Central Station (Direct)',
        distanceMeters: roadDistMeters,
        durationMins: totalMins,
        trafficDelayMins: 0,
        totalDurationMins: totalMins,
        trafficCondition: 'light',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Walk 8 min to nearest Metro Station concourse',
            distanceMeters: 650,
            durationMins: 8,
            maneuver: 'straight',
            startLocation: originCoords,
            endLocation: originCoords,
          },
          {
            instruction: 'Board Blue Line Metro towards Cyber City (Platform 2)',
            distanceMeters: roadDistMeters,
            durationMins: transitTimeMins,
            maneuver: 'straight',
            startLocation: originCoords,
            endLocation: destCoords,
          },
          {
            instruction: 'Exit station via Gate 3 and walk 5 min to destination lobby',
            distanceMeters: 400,
            durationMins: 5,
            maneuver: 'straight',
            startLocation: destCoords,
            endLocation: destCoords,
          },
        ],
        warnings: ['Trains arriving every 6 minutes from Platform 2'],
      };

      const m2: RouteInfo = {
        mode: 'metro',
        summary: 'Magenta Line ➔ Yellow Line Interchange',
        distanceMeters: roadDistMeters + 3500,
        durationMins: totalMins + 6,
        trafficDelayMins: 0,
        totalDurationMins: totalMins + 6,
        trafficCondition: 'light',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Board Magenta Line from Platform 1 (4 min headway)',
            distanceMeters: 12000,
            durationMins: 16,
            maneuver: 'straight',
            startLocation: originCoords,
            endLocation: destCoords,
          },
          {
            instruction: 'Transfer at Hauz Khas to Yellow Line towards Millennium City',
            distanceMeters: 14000,
            durationMins: 19,
            maneuver: 'straight',
            startLocation: originCoords,
            endLocation: destCoords,
          },
        ],
        warnings: ['1 smooth interchange at Hauz Khas Station'],
      };

      const m3: RouteInfo = {
        mode: 'metro',
        summary: 'Rapid Metro Express Link',
        distanceMeters: roadDistMeters - 1500,
        durationMins: Math.max(25, totalMins - 5),
        trafficDelayMins: 0,
        totalDurationMins: Math.max(25, totalMins - 5),
        trafficCondition: 'light',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Board Express Rail from Platform 3',
            distanceMeters: 18000,
            durationMins: 22,
            maneuver: 'straight',
            startLocation: originCoords,
            endLocation: destCoords,
          },
        ],
        warnings: ['High-speed rail corridor (fastest public transit)'],
      };

      return [m1, m2, m3];
    }

    // Default simulated single route
    const baseDurationMins = Math.round(roadDistMeters / 400) + 5;
    return [{
      mode,
      summary: mode === 'walking' ? 'Pedestrian Walkway' : 'Public Transit Route',
      distanceMeters: roadDistMeters,
      durationMins: baseDurationMins,
      trafficDelayMins: 0,
      totalDurationMins: baseDurationMins,
      trafficCondition: 'light',
      tollsPresent: false,
      tollCost: 0,
      steps: this.generateFallbackSteps(originCoords, destCoords),
      warnings: [],
    }];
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
