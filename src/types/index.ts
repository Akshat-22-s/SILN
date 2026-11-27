/**
 * @fileoverview Complete TypeScript type definitions for "Should I Leave Now?" (SILN).
 * SILN is an intelligent departure time assistant and live route monitoring backend
 * that calculates optimal leave times by combining calendar events, real-time traffic,
 * weather impacts, parking buffers, and toll delays.
 *
 * @module types
 */

// ============================================================================
// === 1. Calendar & Geospatial Types =========================================
// ============================================================================

/**
 * Geographic coordinates representing a point on Earth using WGS 84.
 */
export interface GeoCoordinates {
  /**
   * Latitude in decimal degrees (ranges from -90.0 to 90.0).
   * @example 28.6139
   */
  lat: number;

  /**
   * Longitude in decimal degrees (ranges from -180.0 to 180.0).
   * @example 77.2090
   */
  lng: number;
}

/**
 * Backward-compatible alias for {@link GeoCoordinates}.
 */
export type LatLng = GeoCoordinates;

/**
 * Represents a calendar event synchronized from calendar providers (e.g. Google Calendar).
 * Contains timing, destination, and physical presence details used to evaluate departure needs.
 */
export interface CalendarEvent {
  /**
   * Unique identifier of the calendar event (e.g., Google Calendar event ID).
   * @example "evt_abc123xyz"
   */
  id: string;

  /**
   * Title or summary name of the event.
   * @example "Client Strategy Meeting"
   */
  title: string;

  /**
   * Scheduled start time of the event.
   */
  startTime: Date;

  /**
   * Scheduled end time of the event.
   */
  endTime: Date;

  /**
   * Venue or place name if available.
   * @example "Cyber City Tower B"
   */
  location?: string;

  /**
   * Full human-readable physical address.
   * @example "DLF Cyber City, Phase 2, Sector 24, Gurugram, Haryana 122002"
   */
  address?: string;

  /**
   * Resolved geographic coordinates of the event venue.
   */
  coordinates?: GeoCoordinates;

  /**
   * Indicates whether this event requires physical transit/travel.
   * Virtual meetings (e.g., Zoom/Google Meet links with no physical venue) should be false.
   */
  isPhysical: boolean;
}

/**
 * OAuth2 credentials structure for calendar integrations.
 */
export interface OAuthTokens {
  /** Bearer access token for calendar API requests */
  accessToken: string;
  /** Refresh token to acquire new access tokens */
  refreshToken: string;
  /** Expiration timestamp for the current access token */
  expiresAt: Date;
}

// ============================================================================
// === 2. Route & Navigation Types ============================================
// ============================================================================

/**
 * Supported transportation and travel modes for departure route computation.
 * - `driving`: Personal or taxi automobile navigation
 * - `transit`: Public transportation (bus, rail, tram)
 * - `walking`: Pedestrian paths
 * - `metro`: Rapid transit / subway systems
 */
export type TravelMode = 'driving' | 'transit' | 'walking' | 'metro';

/**
 * Real-time traffic condition severity along a travel route.
 * - `light`: Free-flow traffic with negligible delays
 * - `moderate`: Normal rush or steady traffic with minor slowdowns
 * - `heavy`: Significant congestion, recurrent bottlenecks
 * - `severe`: Gridlock, accidents, or major highway closures
 */
export type TrafficCondition = 'light' | 'moderate' | 'heavy' | 'severe';

/**
 * Status indicator reflecting how urgently the user needs to depart.
 * - `PLENTY_OF_TIME`: User has ample buffer before they need to leave
 * - `LEAVE_SOON`: Departure window is approaching (typically 5-15 mins)
 * - `LEAVE_NOW`: Target departure threshold reached; user must start travel immediately
 * - `LATE`: Calculated arrival will exceed target arrival / event start time
 * - `EN_ROUTE`: User is actively traveling toward the destination
 */
export type DepartureStatus =
  | 'PLENTY_OF_TIME'
  | 'LEAVE_SOON'
  | 'LEAVE_NOW'
  | 'LATE'
  | 'EN_ROUTE';

/**
 * A discrete turn-by-turn navigation maneuver step in a calculated route.
 */
export interface NavigationStep {
  /**
   * Formatted text direction instruction.
   * @example "Turn right onto Grand Trunk Rd"
   */
  instruction: string;

  /**
   * Distance covered by this step in meters.
   * @example 850
   */
  distanceMeters: number;

  /**
   * Estimated duration of this step in minutes.
   * @example 3
   */
  durationMins: number;

  /**
   * Standard maneuver keyword (e.g., 'turn-right', 'turn-left', 'merge', 'highway-exit', 'keep-left').
   * @example "turn-right"
   */
  maneuver?: string;

  /**
   * Lane guidance information if provided by routing provider.
   * @example "Stay in the right 2 lanes"
   */
  laneGuidance?: string;

  /**
   * Starting geographic coordinates for this navigation step.
   */
  startLocation: GeoCoordinates;

  /**
   * Ending geographic coordinates for this navigation step.
   */
  endLocation: GeoCoordinates;
}

/**
 * Detailed route analysis including duration, traffic delays, tolls, turn steps, and warnings.
 */
export interface RouteInfo {
  /**
   * Selected mode of travel.
   */
  mode: TravelMode;

  /**
   * High-level summary description of the route or major highways used.
   * @example "NH-24 via Delhi-Meerut Expressway"
   */
  summary: string;

  /**
   * Total route distance in meters.
   * @example 24500
   */
  distanceMeters: number;

  /**
   * Base transit duration in minutes without traffic slowdowns.
   * @example 35
   */
  durationMins: number;

  /**
   * Additional delay in minutes attributed to real-time traffic congestion.
   * @example 12
   */
  trafficDelayMins: number;

  /**
   * Total trip duration in minutes, calculated as durationMins + trafficDelayMins.
   * @example 47
   */
  totalDurationMins: number;

  /**
   * Overall traffic condition assessment for this route.
   */
  trafficCondition: TrafficCondition;

  /**
   * Whether toll plazas/booths are present along this route.
   */
  tollsPresent: boolean;

  /**
   * Estimated monetary toll cost in local currency, if available.
   * @example 165
   */
  tollCost?: number;

  /**
   * Turn-by-turn navigation instructions composing the complete route.
   */
  steps: NavigationStep[];

  /**
   * Encoded polyline string representing the complete route geometry for map rendering.
   */
  polyline?: string;

  /**
   * Route-specific warnings (e.g., closures, unpaved sections, high-occupancy vehicle lanes).
   * @example ["Expressway lane closures near toll plaza"]
   */
  warnings: string[];
}

/**
 * Proposal generated when route monitoring detects a faster alternate route.
 */
export interface RerouteProposal {
  /**
   * Clear explanation for suggesting the reroute.
   * @example "Accident ahead on Expressway causing 18 min delay"
   */
  reason: string;

  /**
   * Delay in minutes currently accumulated on the original route.
   * @example 18
   */
  currentDelayMins: number;

  /**
   * Full route information for the recommended alternate route.
   */
  alternateRoute: RouteInfo;

  /**
   * Net time saved in minutes by switching to the alternate route.
   * @example 11
   */
  timeSavedMins: number;

  /**
   * Deep-link URI to launch the alternate route directly in native navigation (Google Maps, Apple Maps).
   * @example "https://www.google.com/maps/dir/?api=1&destination=28.6139,77.2090"
   */
  deepLink: string;
}

// ============================================================================
// === 3. Weather Types =======================================================
// ============================================================================

/**
 * Atmospheric and weather conditions impacting travel safety and travel velocity.
 */
export interface WeatherInfo {
  /**
   * Primary weather descriptor (e.g., 'Rain', 'Thunderstorm', 'Clear', 'Snow', 'Fog', 'Haze').
   * @example "Rain"
   */
  condition: string;

  /**
   * Ambient temperature in Celsius.
   * @example 26.5
   */
  temperature: number;

  /**
   * Atmospheric visibility in meters.
   * @example 2000
   */
  visibility: number;

  /**
   * Flag indicating whether active rainfall or precipitation is present along the path.
   */
  hasRain: boolean;

  /**
   * Flag indicating whether active snow, sleet, or ice is present along the path.
   */
  hasSnow: boolean;

  /**
   * Flag indicating whether road waterlogging or urban flooding has been flagged.
   */
  hasWaterlogging: boolean;

  /**
   * Wind speed in meters per second (m/s).
   * @example 7.2
   */
  windSpeed: number;

  /**
   * Computed safety buffer in minutes added to account for weather-related travel deceleration.
   * @example 10
   */
  weatherBufferMins: number;

  /**
   * Official weather alert summaries or warnings issued by meteorological agencies.
   * @example ["Yellow alert for heavy showers during afternoon commute"]
   */
  alerts: string[];
}

// ============================================================================
// === 4. Departure Engine Types ==============================================
// ============================================================================

/**
 * Dynamic buffer minutes added to the base transit duration to formulate a reliable departure schedule.
 */
export interface DynamicBuffer {
  /**
   * Estimated parking buffer in minutes (finding a spot, walking from garage/parking lot).
   * Typically 0-10 minutes.
   * @example 5
   */
  parkingBufferMins: number;

  /**
   * Estimated delay in minutes introduced by stopping/queuing at toll booths.
   * Typically 0-5 minutes.
   * @example 3
   */
  tollDelayMins: number;

  /**
   * Dynamic buffer in minutes calculated from current weather hazards.
   * Typically 0-15 minutes.
   * @example 8
   */
  weatherBufferMins: number;

  /**
   * Sum total of all calculated buffer minutes:
   * totalBufferMins = parkingBufferMins + tollDelayMins + weatherBufferMins.
   * @example 16
   */
  totalBufferMins: number;
}

/**
 * Comprehensive calculation produced by the SILN Departure Engine.
 * Evaluates target arrival time, transit durations, buffers, and exact leave time.
 */
export interface DepartureCalculation {
  /**
   * The calendar event associated with this trip.
   */
  event: CalendarEvent;

  /**
   * Target arrival time at the venue (typically T_event minus venue arrival buffer, e.g. 5 mins prior).
   */
  targetArrivalTime: Date;

  /**
   * Total transit duration in minutes (including base duration + real-time traffic delay).
   */
  transitDuration: number;

  /**
   * Itemized dynamic buffers (parking, tolls, weather).
   */
  dynamicBuffer: DynamicBuffer;

  /**
   * Exact calculated departure time:
   * departureTime = targetArrivalTime - transitDuration - totalBufferMins.
   */
  departureTime: Date;

  /**
   * Real-time departure status classification based on current time versus departureTime.
   */
  status: DepartureStatus;

  /**
   * Signed minutes remaining until departureTime.
   * Positive indicates time remaining; negative indicates late departure.
   * @example 22
   */
  minutesUntilDeparture: number;

  /**
   * The optimal route information selected for the departure calculation.
   */
  route: RouteInfo;

  /**
   * Available alternative routes compared during planning.
   */
  routes?: RouteInfo[];

  /**
   * Weather information evaluated along the journey.
   */
  weather: WeatherInfo;
}

// ============================================================================
// === 5. Notification Types ==================================================
// ============================================================================

/**
 * Formatted departure notification payload dispatched to user devices via push notifications.
 */
export interface DepartureNotification {
  /**
   * Name of the calendar event.
   * @example "Quarterly Business Review"
   */
  eventTitle: string;

  /**
   * Minutes remaining until the user must leave.
   * @example 15
   */
  minutesUntilDeparture: number;

  /**
   * Human-readable target arrival time string.
   * @example "10:55 AM"
   */
  targetArrivalTime: string;

  /**
   * Short route overview.
   * @example "Via MG Road & Outer Ring Rd"
   */
  routeSummary: string;

  /**
   * Current traffic state on the route.
   */
  trafficCondition: TrafficCondition;

  /**
   * Whether a parking buffer has been factored into the calculation.
   */
  parkingBufferIncluded: boolean;

  /**
   * Native deep link URI that immediately launches turn-by-turn navigation upon click.
   * @example "google.navigation:q=28.4595,77.0266&mode=d"
   */
  navigationDeepLink: string;

  /**
   * Formatted push notification banner message.
   * @example "Leave now for 'Quarterly Business Review'. Traffic is heavy (+12m) via MG Road. Arrive by 10:55 AM."
   */
  message: string;
}

// ============================================================================
// === 6. Widget / Live Activity Types ========================================
// ============================================================================

/**
 * Event overview section for the Live Activity / Lock Screen widget.
 */
export interface LiveActivityEventInfo {
  /** Title of the event */
  title: string;
  /** Formatted event start time (e.g. "11:00 AM") */
  event_time: string;
  /** Target arrival time string (e.g. "10:55 AM") */
  target_arrival: string;
}

/**
 * Departure monitor countdown section for the Live Activity widget.
 */
export interface LiveActivityDepartureMonitor {
  /** Current departure urgency status */
  status: DepartureStatus;
  /** Minutes remaining until departure */
  minutes_until_departure: number;
  /** Formatted departure time string (e.g. "10:18 AM") */
  departure_time: string;
  /** Active travel mode */
  mode: TravelMode;
}

/**
 * Quick-action navigation deep link block for the Live Activity widget.
 */
export interface LiveActivityNavigationAction {
  /** Deep-link URL to launch Google Maps / Apple Maps / Waze */
  deep_link: string;
  /** First upcoming maneuver hint (e.g. "Head south on 5th Ave") */
  first_maneuver: string;
}

/**
 * Vehicle and route monitoring block for the Live Activity widget.
 */
export interface LiveActivityVehicleNavigation {
  /** Summary of recommended highway or route */
  recommended_route: string;
  /** Base drive time in minutes */
  estimated_drive_time_mins: number;
  /** Traffic delay in minutes */
  traffic_delay_mins: number;
  /** Whether tolls are encountered along this route */
  tolls_present: boolean;
  /** Allocated parking buffer in minutes */
  parking_buffer_mins: number;
  /** Interactive navigation action triggers */
  navigation_action: LiveActivityNavigationAction;
}

/**
 * State object backing iOS Dynamic Island / Live Activity and Android lock screen widgets.
 * Matches snake_case serialization expected by client widget renderers.
 */
export interface LiveActivityWidget {
  /** Event information block */
  event_info: LiveActivityEventInfo;
  /** Departure monitoring and countdown status */
  departure_monitor: LiveActivityDepartureMonitor;
  /** Navigation and route summary block */
  vehicle_navigation: LiveActivityVehicleNavigation;
}

// ============================================================================
// === 7. API Request / Response Types ========================================
// ============================================================================

/**
 * Request payload for trip departure planning endpoint (`POST /api/trips/plan`).
 */
export interface TripPlanRequest {
  /**
   * Optional calendar event identifier. If specified, backend fetches
   * destination, start time, and title directly from the calendar store.
   */
  eventId?: string;

  /**
   * Destination geographic coordinates if not supplied via calendar event.
   */
  destination?: GeoCoordinates;

  /**
   * Free-text destination address or place name to geocode.
   * @example "Cyber City, Gurugram"
   */
  destinationAddress?: string;

  /**
   * Desired transportation mode (defaults to 'driving').
   */
  mode?: TravelMode;

  /**
   * Desired departure time as an ISO 8601 string.
   * If provided, calculations center around this time.
   * @example "2026-10-10T09:30:00.000Z"
   */
  departBy?: string;

  /**
   * Desired arrival deadline as an ISO 8601 string.
   * If provided, departure time is back-calculated from this deadline.
   * @example "2026-10-10T10:15:00.000Z"
   */
  arriveBy?: string;
}

/**
 * Response payload returned by trip departure planning endpoint.
 */
export interface TripPlanResponse {
  /** Assigned trip identifier if registered/persisted */
  tripId?: string;
  /** Full departure calculation and timetable */
  calculation: DepartureCalculation;
  /** Formatted push notification content ready for dispatch */
  notification: DepartureNotification;
  /** Real-time widget payload for Live Activity / Lock Screen updates */
  widget: LiveActivityWidget;
  /** Multi-route alternatives available for selection */
  alternativeRoutes?: RouteInfo[];
}

/**
 * Payload to create a custom user-planned trip from the application.
 */
export interface CreateCustomTripRequest {
  title: string;
  destinationAddress: string;
  arriveBy: string; // ISO 8601 string
  mode?: TravelMode;
  venueType?: 'commercial' | 'airport' | 'standard' | 'hospital';
}

/**
 * Request payload to initiate active navigation monitoring (`POST /api/navigation/start`).
 */
export interface NavigationStartRequest {
  /** Identifier of the selected route to track */
  routeId: string;
  /** Current user location coordinates */
  currentLocation: GeoCoordinates;
}

/**
 * Real-time navigation progress update broadcast over WebSocket or polling.
 */
export interface NavigationUpdate {
  /** The navigation step the user is currently traversing */
  currentStep: NavigationStep;
  /** The subsequent upcoming navigation step */
  nextStep?: NavigationStep;
  /** Remaining distance to destination in meters */
  remainingDistanceMeters: number;
  /** Remaining transit time to destination in minutes */
  remainingTimeMins: number;
  /** Real-time reroute recommendation if heavy congestion has developed ahead */
  rerouteProposal?: RerouteProposal;
}

/**
 * Standard API envelope error details.
 */
export interface ApiError {
  /** Machine-readable error code */
  code: string;
  /** Human-readable explanation */
  message: string;
  /** Optional contextual debugging details */
  details?: unknown;
}

/**
 * Standard REST API response envelope.
 */
export interface ApiResponse<T> {
  /** Whether the request succeeded */
  success: boolean;
  /** Response payload on success */
  data?: T;
  /** Error information on failure */
  error?: ApiError;
  /** ISO 8601 server response timestamp */
  timestamp: string;
}

// ============================================================================
// === 8. Application Configuration Types =====================================
// ============================================================================

/**
 * Minimum and maximum numeric bounds configuration.
 */
export interface MinMaxRange {
  /** Lower bound (inclusive) */
  min: number;
  /** Upper bound (inclusive) */
  max: number;
}

/**
 * Application-wide configuration parameters for SILN services and departure engine.
 */
export interface AppConfig {
  /** API key for Google Maps Platform (Directions, Geocoding, Distance Matrix) */
  googleMapsApiKey: string;

  /** Google OAuth2 Client ID for Google Calendar API integration */
  googleCalendarClientId: string;

  /** Google OAuth2 Client Secret for Google Calendar API integration */
  googleCalendarClientSecret: string;

  /** API key for OpenWeatherMap / weather service provider */
  openWeatherMapApiKey: string;

  /** HTTP server listening port (e.g. 3000) */
  port: number;

  /**
   * Default buffer in minutes subtracted from event start time to reach venue early.
   * @default 5
   */
  defaultVenueBufferMins: number;

  /**
   * Min/max boundary range in minutes for destination parking search buffers.
   * @example { min: 0, max: 10 }
   */
  parkingBufferMins: MinMaxRange;

  /**
   * Min/max boundary range in minutes for highway toll delay adjustments.
   * @example { min: 0, max: 5 }
   */
  tollDelayMins: MinMaxRange;

  /**
   * Min/max boundary range in minutes for weather hazard delay buffers.
   * @example { min: 0, max: 15 }
   */
  weatherBufferMins: MinMaxRange;

  /**
   * Threshold in minutes of time savings required before presenting a reroute proposal.
   * Prevents erratic route switching for negligible gains.
   * @default 3
   */
  rerouteThresholdMins: number;

  /**
   * Polling frequency in seconds for real-time traffic congestion monitoring.
   * @default 60
   */
  congestionCheckIntervalSecs: number;
}

// ============================================================================
// === 9. Auxiliary & Compatibility Types =====================================
// ============================================================================

/**
 * Resolved location entity containing address string, coordinates, and place ID.
 */
export interface GeoLocation {
  /** Formatted street address */
  address: string;
  /** Geographic coordinate pair */
  coordinates: GeoCoordinates;
  /** Google Place ID if resolved */
  placeId?: string;
}

/**
 * Supported native navigation applications for launching deep links.
 */
export type NavigationApp = 'google_maps' | 'apple_maps' | 'waze';

/**
 * Deep link URI payload targeting a specific mobile navigation client.
 */
export interface DeepLink {
  /** Target navigation application */
  app: NavigationApp;
  /** Full URL / custom scheme URI */
  url: string;
}

/**
 * Overall life-cycle status of a planned trip.
 */
export type TripStatus = 'planning' | 'upcoming' | 'active' | 'completed' | 'cancelled';

/**
 * Active navigation session tracking live driving/transit progress.
 */
export interface NavigationSession {
  sessionId: string;
  tripId: string;
  userId?: string;
  status: 'idle' | 'navigating' | 'rerouting' | 'arrived' | 'paused';
  currentLocation: GeoCoordinates;
  currentStepIndex: number;
  route: RouteInfo;
  estimatedArrival: Date;
  startedAt: Date;
  lastUpdatedAt: Date;
  activeReroute?: RerouteProposal;
}

/**
 * Push notification category.
 */
export type NotificationType =
  | 'departure_nudge'
  | 'traffic_alert'
  | 'reroute_suggestion'
  | 'weather_alert'
  | 'departure_reminder'
  | 'general';

/**
 * Push notification representation for scheduling and dispatching.
 */
export interface PushNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  sentAt?: Date;
  scheduledFor?: Date;
  delivered: boolean;
}

/**
 * Trip record model.
 */
export interface Trip {
  id: string;
  userId: string;
  title: string;
  event?: CalendarEvent;
  origin: GeoCoordinates | string;
  destination: GeoCoordinates | string;
  destinationName?: string;
  travelMode: TravelMode;
  targetArrivalTime: Date;
  calculation: DepartureCalculation;
  status: TripStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Route monitor periodic health check update.
 */
export interface RouteMonitorUpdate {
  tripId: string;
  trafficCondition: TrafficCondition;
  currentDurationMins: number;
  originalDurationMins: number;
  delayMins: number;
  shouldReroute: boolean;
  rerouteProposal?: RerouteProposal;
  checkedAt: Date;
}
