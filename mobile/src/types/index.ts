export type TravelMode = 'driving' | 'transit' | 'walking' | 'metro';
export type DepartureStatus = 'PLENTY_OF_TIME' | 'LEAVE_SOON' | 'LEAVE_NOW' | 'LATE' | 'EN_ROUTE';

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  location?: string;
  address?: string;
  coordinates?: GeoCoordinates;
  isPhysical: boolean;
}

export interface DynamicBuffer {
  parkingBufferMins: number;
  tollDelayMins: number;
  weatherBufferMins: number;
  totalBufferMins: number;
}

export interface NavigationStep {
  instruction: string;
  distanceMeters: number;
  durationMins: number;
  maneuver?: string;
  laneGuidance?: string;
  startLocation: GeoCoordinates;
  endLocation: GeoCoordinates;
}

export interface RouteInfo {
  mode: TravelMode;
  summary: string;
  distanceMeters: number;
  durationMins: number;
  trafficDelayMins: number;
  totalDurationMins: number;
  trafficCondition: 'light' | 'moderate' | 'heavy' | 'severe';
  tollsPresent: boolean;
  tollCost?: number;
  steps: NavigationStep[];
  polyline?: string;
  warnings: string[];
}

export interface RerouteProposal {
  reason: string;
  currentDelayMins: number;
  alternateRoute: RouteInfo;
  timeSavedMins: number;
  deepLink: string;
}

export interface WeatherInfo {
  condition: string;
  temperature: number;
  visibility: number;
  hasRain: boolean;
  hasSnow: boolean;
  hasWaterlogging: boolean;
  windSpeed: number;
  weatherBufferMins: number;
  alerts: string[];
}

export interface DepartureCalculation {
  event: CalendarEvent;
  targetArrivalTime: string;
  transitDuration: number;
  dynamicBuffer: DynamicBuffer;
  departureTime: string;
  status: DepartureStatus;
  minutesUntilDeparture: number;
  route: RouteInfo;
  routes?: RouteInfo[];
  weather: WeatherInfo;
}

export interface DepartureNotification {
  eventTitle: string;
  minutesUntilDeparture: number;
  targetArrivalTime: string;
  routeSummary: string;
  trafficCondition: string;
  parkingBufferIncluded: boolean;
  navigationDeepLink: string;
  message: string;
}

export interface LiveActivityWidget {
  event_info: {
    title: string;
    event_time: string;
    target_arrival: string;
  };
  departure_monitor: {
    status: DepartureStatus;
    minutes_until_departure: number;
    departure_time: string;
    mode: TravelMode;
  };
  vehicle_navigation: {
    recommended_route: string;
    estimated_drive_time_mins: number;
    traffic_delay_mins: number;
    tolls_present: boolean;
    parking_buffer_mins: number;
    navigation_action: {
      deep_link: string;
      first_maneuver: string;
    };
  };
}

export interface TripPlanResponse {
  tripId: string;
  calculation: DepartureCalculation;
  notification: DepartureNotification;
  widget: LiveActivityWidget;
  alternativeRoutes?: RouteInfo[];
}

export interface CreateCustomTripRequest {
  title: string;
  destinationAddress: string;
  arriveBy: string;
  mode?: TravelMode;
  venueType?: 'commercial' | 'airport' | 'standard' | 'hospital';
}
