import axios from 'axios';
import { Platform } from 'react-native';
import { CalendarEvent, LiveActivityWidget, TravelMode, TripPlanResponse } from '../types';

// Automatically detect host: uses 172.22.218.35 on mobile Expo Go and window.location on web
const HOST = Platform.OS === 'web'
  ? (typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : 'localhost')
  : '172.22.218.35';

export const API_BASE_URL = `http://${HOST}:3000/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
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
   * Plans departure for a destination or calendar event
   */
  async planTrip(destinationAddress: string, mode: TravelMode = 'driving'): Promise<TripPlanResponse> {
    try {
      const res = await api.post('/trips/plan', {
        destinationAddress,
        mode,
      });
      if (res.data?.success && res.data.data) {
        return res.data.data;
      }
    } catch {
      // Fallback simulated calculation
    }

    const isMetro = mode === 'metro';
    const driveTime = isMetro ? 43 : 34;
    const parkingBuffer = isMetro ? 0 : 5;
    const tollPresent = !isMetro;

    return {
      tripId: `trip_offline_${Date.now()}`,
      calculation: {
        event: {
          id: 'evt_demo',
          title: destinationAddress,
          startTime: new Date(Date.now() + 45 * 60000).toISOString(),
          endTime: new Date(Date.now() + 105 * 60000).toISOString(),
          location: destinationAddress,
          isPhysical: true,
        },
        targetArrivalTime: new Date(Date.now() + 40 * 60000).toISOString(),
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
        route: {
          mode,
          summary: isMetro ? 'Blue Line Metro via Central Station' : 'NH-24 via Expressway',
          distanceMeters: 24500,
          durationMins: 28,
          trafficDelayMins: 6,
          totalDurationMins: driveTime,
          trafficCondition: 'moderate',
          tollsPresent: tollPresent,
          tollCost: tollPresent ? 80 : 0,
          steps: [
            {
              instruction: isMetro ? 'Walk 8 min to Central Station' : 'Turn right onto Grand Trunk Rd',
              distanceMeters: 200,
              durationMins: 1,
              maneuver: 'turn-right',
              laneGuidance: 'Stay in right 2 lanes',
              startLocation: { lat: 28.6139, lng: 77.2090 },
              endLocation: { lat: 28.6145, lng: 77.2100 },
            },
            {
              instruction: isMetro ? 'Board Blue Line towards Cyber City (Platform 2)' : 'Continue onto Expressway for 20 km',
              distanceMeters: 20000,
              durationMins: 25,
              maneuver: 'straight',
              startLocation: { lat: 28.6145, lng: 77.2100 },
              endLocation: { lat: 28.5000, lng: 77.1000 },
            },
          ],
          warnings: tollPresent ? ['Tolls present on route'] : [],
        },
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
        routeSummary: isMetro ? 'Blue Line Metro' : 'NH-24 via Expressway',
        trafficCondition: 'moderate',
        parkingBufferIncluded: parkingBuffer > 0,
        navigationDeepLink: 'https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving',
        message: `🚨 Leave in 7 mins to reach "${destinationAddress}" by 1:55 PM.\n🚗 Route: NH-24 via Expressway\n📍 Parking Buffer: +5 mins included`,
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
          recommended_route: isMetro ? 'Blue Line Metro' : 'NH-24 via Expressway',
          estimated_drive_time_mins: driveTime,
          traffic_delay_mins: 6,
          tolls_present: tollPresent,
          parking_buffer_mins: parkingBuffer,
          navigation_action: {
            deep_link: 'https://www.google.com/maps/dir/?api=1&destination=28.495,77.0895&travelmode=driving',
            first_maneuver: isMetro ? 'Walk 8 min to Central Station' : 'Turn right onto Grand Trunk Rd in 200m',
          },
        },
      },
    };
  },
};
