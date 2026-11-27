import axios from 'axios';
import { Platform } from 'react-native';
import {
  CalendarEvent,
  CreateCustomTripRequest,
  LiveActivityWidget,
  RouteInfo,
  TravelMode,
  TripPlanResponse,
} from '../types';

// Automatically detect host: uses public tunnel when hosted on loca.lt, localhost on web dev, and LAN IP on Expo Go
const getBaseUrl = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location) {
    if (window.location.hostname.includes('loca.lt')) {
      return 'https://heavy-lions-yell.loca.lt/api';
    }
    const host = window.location.hostname || 'localhost';
    return `http://${host}:3000/api`;
  }
  return 'http://192.168.1.2:3000/api';
};

export const API_BASE_URL = getBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 6000,
  headers: {
    'bypass-tunnel-reminder': 'true',
  },
});

export const apiClient = {
  /**
   * Health check
   */
  async checkHealth(): Promise<boolean> {
    try {
      const res = await api.get('/health');
      return res.data?.status === 'ok';
    } catch {
      return false;
    }
  },

  /**
   * Fetches upcoming trips from calendar
   */
  async getUpcomingTrips(): Promise<CalendarEvent[]> {
    try {
      const res = await api.get('/trips/upcoming');
      if (res.data?.success && res.data.data?.physicalTrips) {
        return res.data.data.physicalTrips.map((item: any) => item.event);
      }
    } catch {
      // Fallback offline mock data
    }
    return [
      {
        id: 'evt_client_meeting_1400',
        title: 'Client Meeting',
        startTime: new Date(Date.now() + 45 * 60000).toISOString(),
        endTime: new Date(Date.now() + 105 * 60000).toISOString(),
        location: 'DLF Cyber City, Tower B, Gurugram',
        address: 'DLF Cyber City, Phase 2, Sector 24, Gurugram',
        coordinates: { lat: 28.4950, lng: 77.0895 },
        isPhysical: true,
      },
      {
        id: 'evt_arch_review_1630',
        title: 'Architecture Review',
        startTime: new Date(Date.now() + 160 * 60000).toISOString(),
        endTime: new Date(Date.now() + 220 * 60000).toISOString(),
        location: 'Design Studio, Sector 62, Noida',
        address: 'Sector 62, Noida, Uttar Pradesh',
        coordinates: { lat: 28.6280, lng: 77.3649 },
        isPhysical: true,
      },
      {
        id: 'evt_dinner_2000',
        title: 'Dinner with Team',
        startTime: new Date(Date.now() + 360 * 60000).toISOString(),
        endTime: new Date(Date.now() + 420 * 60000).toISOString(),
        location: 'Cyber Hub, Gurugram',
        address: 'Cyber Hub, DLF Cyber City, Gurugram',
        coordinates: { lat: 28.4940, lng: 77.0880 },
        isPhysical: true,
      },
    ];
  },

  /**
   * Generates simulated multi-route options for offline fallback
   */
  getOfflineSimulatedRoutes(mode: TravelMode, destinationAddress: string): RouteInfo[] {
    const isMetro = mode === 'metro';
    if (isMetro) {
      return [
        {
          mode: 'metro',
          summary: 'Blue Line Direct Express (via Central Stn)',
          distanceMeters: 24500,
          durationMins: 38,
          trafficDelayMins: 0,
          totalDurationMins: 38,
          trafficCondition: 'light',
          tollsPresent: false,
          steps: [
            {
              instruction: 'Walk 5 min to Central Metro Station (Platform 2)',
              distanceMeters: 350,
              durationMins: 5,
              maneuver: 'walk',
              startLocation: { lat: 28.6139, lng: 77.2090 },
              endLocation: { lat: 28.6145, lng: 77.2100 },
            },
            {
              instruction: 'Board Blue Line Express toward destination (14 stations)',
              distanceMeters: 24000,
              durationMins: 33,
              maneuver: 'straight',
              startLocation: { lat: 28.6145, lng: 77.2100 },
              endLocation: { lat: 28.4950, lng: 77.0895 },
            },
          ],
          warnings: ['AC Express coach • High frequency (every 4m)'],
        },
        {
          mode: 'metro',
          summary: 'Yellow Line + Rapid Metro Interchange',
          distanceMeters: 26800,
          durationMins: 46,
          trafficDelayMins: 0,
          totalDurationMins: 46,
          trafficCondition: 'light',
          tollsPresent: false,
          steps: [
            {
              instruction: 'Board Yellow Line at Connaught Place to Sikanderpur',
              distanceMeters: 22000,
              durationMins: 35,
              maneuver: 'straight',
              startLocation: { lat: 28.6304, lng: 77.2177 },
              endLocation: { lat: 28.4817, lng: 77.0932 },
            },
            {
              instruction: 'Transfer to Rapid Metro at Sikanderpur Concourse (5m walkway)',
              distanceMeters: 4800,
              durationMins: 11,
              maneuver: 'transfer',
              startLocation: { lat: 28.4817, lng: 77.0932 },
              endLocation: { lat: 28.4950, lng: 77.0895 },
            },
          ],
          warnings: ['Interchange walkway duration: 5 mins'],
        },
        {
          mode: 'metro',
          summary: 'Airport Express + Shuttle Corridor',
          distanceMeters: 28000,
          durationMins: 42,
          trafficDelayMins: 0,
          totalDurationMins: 42,
          trafficCondition: 'light',
          tollsPresent: false,
          steps: [
            {
              instruction: 'Board Airport Express Superfast (Speed 90 km/h)',
              distanceMeters: 25000,
              durationMins: 25,
              maneuver: 'straight',
              startLocation: { lat: 28.6433, lng: 77.2195 },
              endLocation: { lat: 28.5562, lng: 77.0999 },
            },
          ],
          warnings: ['Premium express token required'],
        },
      ];
    }

    return [
      {
        mode: 'driving',
        summary: 'NH-48 via Expressway (Fastest with Toll)',
        distanceMeters: 24500,
        durationMins: 28,
        trafficDelayMins: 6,
        totalDurationMins: 34,
        trafficCondition: 'moderate',
        tollsPresent: true,
        tollCost: 80,
        steps: [
          {
            instruction: 'Turn right onto Grand Trunk Rd',
            distanceMeters: 200,
            durationMins: 1,
            maneuver: 'turn-right',
            laneGuidance: 'Stay in right 2 lanes',
            startLocation: { lat: 28.6139, lng: 77.2090 },
            endLocation: { lat: 28.6145, lng: 77.2100 },
          },
          {
            instruction: 'Merge onto NH-48 Expressway (Pay FASTag toll ₹80)',
            distanceMeters: 20000,
            durationMins: 25,
            maneuver: 'merge',
            startLocation: { lat: 28.6145, lng: 77.2100 },
            endLocation: { lat: 28.5000, lng: 77.1000 },
          },
        ],
        warnings: ['FASTag Toll Plaza ahead', 'Moderate congestion near IGI cutoff'],
      },
      {
        mode: 'driving',
        summary: 'Outer Arterial Ring Road (Toll-Free)',
        distanceMeters: 29000,
        durationMins: 41,
        trafficDelayMins: 4,
        totalDurationMins: 45,
        trafficCondition: 'light',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Take Mahatma Gandhi Marg / Ring Road exit',
            distanceMeters: 12000,
            durationMins: 18,
            maneuver: 'turn-left',
            startLocation: { lat: 28.6139, lng: 77.2090 },
            endLocation: { lat: 28.5400, lng: 77.1800 },
          },
          {
            instruction: 'Continue along Mehrauli-Gurugram Road (Toll-free arterials)',
            distanceMeters: 17000,
            durationMins: 27,
            maneuver: 'straight',
            startLocation: { lat: 28.5400, lng: 77.1800 },
            endLocation: { lat: 28.4950, lng: 77.0895 },
          },
        ],
        warnings: ['Toll-free route: saves ₹80, +11 mins driving time'],
      },
      {
        mode: 'driving',
        summary: 'Southern Green Corridor (Eco Flow)',
        distanceMeters: 26500,
        durationMins: 36,
        trafficDelayMins: 2,
        totalDurationMins: 38,
        trafficCondition: 'light',
        tollsPresent: false,
        tollCost: 0,
        steps: [
          {
            instruction: 'Head south via Ridge Road green corridor',
            distanceMeters: 8000,
            durationMins: 11,
            maneuver: 'straight',
            startLocation: { lat: 28.6139, lng: 77.2090 },
            endLocation: { lat: 28.5600, lng: 77.1600 },
          },
          {
            instruction: 'Follow Nelson Mandela Marg towards destination',
            distanceMeters: 18500,
            durationMins: 27,
            maneuver: 'straight',
            startLocation: { lat: 28.5600, lng: 77.1600 },
            endLocation: { lat: 28.4950, lng: 77.0895 },
          },
        ],
        warnings: ['Low-speed eco zone (50 km/h limit) • Zero tolls'],
      },
    ];
  },

  /**
   * Plans departure for a destination or calendar event
   */
  async planTrip(
    destinationAddress: string,
    mode: TravelMode = 'driving',
    arriveBy?: string
  ): Promise<TripPlanResponse> {
    try {
      const res = await api.post('/trips/plan', {
        destinationAddress,
        mode,
        arriveBy,
      });
      if (res.data?.success && res.data.data) {
        return res.data.data;
      }
    } catch {
      // Fallback simulated calculation
    }

    const isMetro = mode === 'metro';
    const driveTime = isMetro ? 38 : 34;
    const parkingBuffer = isMetro ? 0 : 5;
    const tollPresent = !isMetro;
    const simulatedRoutes = this.getOfflineSimulatedRoutes(mode, destinationAddress);
    const primaryRoute = simulatedRoutes[0];

    return {
      tripId: `trip_offline_${Date.now()}`,
      alternativeRoutes: simulatedRoutes,
      calculation: {
        event: {
          id: 'evt_demo',
          title: destinationAddress,
          startTime: arriveBy || new Date(Date.now() + 45 * 60000).toISOString(),
          endTime: new Date(Date.now() + 105 * 60000).toISOString(),
          location: destinationAddress,
          isPhysical: true,
        },
        targetArrivalTime: arriveBy || new Date(Date.now() + 40 * 60000).toISOString(),
        transitDuration: driveTime,
        dynamicBuffer: {
          parkingBufferMins: parkingBuffer,
          tollDelayMins: tollPresent ? 3 : 0,
          weatherBufferMins: 0,
          totalBufferMins: parkingBuffer + (tollPresent ? 3 : 0),
        },
        departureTime: new Date(Date.now() + 7 * 60000).toISOString(),
        status: 'LEAVE_SOON',
        minutesUntilDeparture: 7,
        route: primaryRoute,
        routes: simulatedRoutes,
        weather: {
          condition: 'Clear',
          temperature: 28,
          visibility: 9000,
          hasRain: false,
          hasSnow: false,
          hasWaterlogging: false,
          windSpeed: 4,
          weatherBufferMins: 0,
          alerts: [],
        },
      },
      notification: {
        eventTitle: destinationAddress,
        minutesUntilDeparture: 7,
        targetArrivalTime: '1:55 PM',
        routeSummary: primaryRoute.summary,
        trafficCondition: primaryRoute.trafficCondition,
        parkingBufferIncluded: parkingBuffer > 0,
        navigationDeepLink: 'https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving',
        message: `🚨 Leave in 7 mins to reach "${destinationAddress}" by 1:55 PM.\n🚗 Route: ${primaryRoute.summary}\n📍 Parking Buffer: +${parkingBuffer} mins included`,
      },
      widget: {
        event_info: {
          title: destinationAddress,
          event_time: '14:00',
          target_arrival: '13:55',
        },
        departure_monitor: {
          status: 'LEAVE_SOON',
          minutes_until_departure: 7,
          departure_time: '13:16',
          mode,
        },
        vehicle_navigation: {
          recommended_route: primaryRoute.summary,
          estimated_drive_time_mins: driveTime,
          traffic_delay_mins: primaryRoute.trafficDelayMins,
          tolls_present: tollPresent,
          parking_buffer_mins: parkingBuffer,
          navigation_action: {
            deep_link: 'https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving',
            first_maneuver: isMetro ? 'Walk 5 min to Central Station' : 'Turn right onto Grand Trunk Rd in 200m',
          },
        },
      },
    };
  },

  /**
   * Creates and saves a new custom planned trip on the backend
   */
  async createCustomTrip(payload: CreateCustomTripRequest): Promise<TripPlanResponse> {
    try {
      const res = await api.post('/trips', payload);
      if (res.data?.success && res.data.data) {
        return res.data.data;
      }
    } catch (err) {
      console.warn('Backend custom trip creation failed, using offline fallback', err);
    }

    // Offline fallback for custom trip
    return this.planTrip(payload.destinationAddress, payload.mode || 'driving', payload.arriveBy);
  },
};
