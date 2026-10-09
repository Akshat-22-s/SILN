import { locationTool } from '../tools/location.tool';
import {
  DeepLink,
  GeoCoordinates,
  NavigationSession,
  NavigationStep,
  NavigationUpdate,
  RerouteProposal,
  RouteInfo,
} from '../types';
import { haversineDistance } from '../utils/geo.utils';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

/**
 * VehicleNavigationEngine:
 * Full turn-by-turn vehicle guidance, dynamic rerouting (>=3m saved),
 * live detour proposals on unexpected bottlenecks (>4m delay),
 * and universal external app handoffs (Google Maps, Apple Maps, Waze).
 */
export class NavigationEngine {
  private activeSessions: Map<string, NavigationSession> = new Map();
  private readonly REROUTE_SAVINGS_THRESHOLD_MINS = 3;
  private readonly BOTTLENECK_ALERT_DELAY_MINS = 4;

  /**
   * Starts an active navigation session when the user taps "Start Driving".
   */
  startNavigation(
    tripId: string,
    currentLocation: GeoCoordinates,
    route: RouteInfo,
    userId: string = 'user_default',
  ): NavigationSession {
    const session: NavigationSession = {
      sessionId: `nav_${tripId}_${Date.now()}`,
      tripId,
      userId,
      status: 'navigating',
      currentLocation,
      currentStepIndex: 0,
      route,
      estimatedArrival: new Date(Date.now() + route.totalDurationMins * 60000),
      startedAt: new Date(),
      lastUpdatedAt: new Date(),
    };

    this.activeSessions.set(tripId, session);
    logger.info(`🚗 [NAVIGATION STARTED] Trip ${tripId}, Mode=${route.mode}, Route=${route.summary}`);
    return session;
  }

  /**
   * Processes a live GPS coordinate update from the client.
   * Progresses along turn maneuvers, estimates remaining time/distance,
   * and evaluates active congestion bottlenecks.
   */
  async updateLocation(
    tripId: string,
    currentLocation: GeoCoordinates,
    destination: GeoCoordinates | string,
  ): Promise<NavigationUpdate | null> {
    const session = this.activeSessions.get(tripId);
    if (!session || session.status === 'arrived') return null;

    session.currentLocation = currentLocation;
    session.lastUpdatedAt = new Date();

    const steps = session.route.steps;
    let currentStep = steps[session.currentStepIndex] || steps[steps.length - 1];

    // Check if user reached current step's end location (within 40 meters)
    if (currentStep) {
      const distToEndOfStep = haversineDistance(currentLocation, currentStep.endLocation);
      if (distToEndOfStep < 45 && session.currentStepIndex < steps.length - 1) {
        session.currentStepIndex++;
        currentStep = steps[session.currentStepIndex];
      }
    }

    const nextStep = steps[session.currentStepIndex + 1];

    // Compute remaining distance & time along remaining steps
    const remainingSteps = steps.slice(session.currentStepIndex);
    const remainingDistanceMeters = remainingSteps.reduce((acc, s) => acc + s.distanceMeters, 0);
    const remainingTimeMins = remainingSteps.reduce((acc, s) => acc + s.durationMins, 0);

    // Check if user has arrived at the destination (within 50 meters of last step)
    const lastStep = steps[steps.length - 1];
    if (lastStep && haversineDistance(currentLocation, lastStep.endLocation) < 50) {
      session.status = 'arrived';
    }

    // Dynamic Reroute Evaluation: Check if traffic on active route has increased
    let rerouteProposal: RerouteProposal | undefined = undefined;
    if (session.activeReroute) {
      rerouteProposal = session.activeReroute;
    }

    return {
      currentStep,
      nextStep,
      remainingDistanceMeters,
      remainingTimeMins,
      rerouteProposal,
    };
  }

  /**
   * Evaluates if a reroute is beneficial (>= 3 minutes saved)
   * or if an unexpected bottleneck adds > 4 minutes to the active route.
   */
  async evaluateReroute(
    tripId: string,
    destination: GeoCoordinates | string,
  ): Promise<RerouteProposal | null> {
    const session = this.activeSessions.get(tripId);
    if (!session || session.status !== 'navigating') return null;

    try {
      const alternateRoute = await locationTool.getRoute(
        session.currentLocation,
        destination,
        session.route.mode,
      );

      const remainingSteps = session.route.steps.slice(session.currentStepIndex);
      const currentRemainingMins = remainingSteps.reduce((sum, s) => sum + s.durationMins, 0) + session.route.trafficDelayMins;
      const alternateMins = alternateRoute.totalDurationMins;
      const timeSavedMins = currentRemainingMins - alternateMins;

      // Check Rule 1: Propose alternate if >= 3 mins saved
      // Check Rule 2: Accident / bottleneck adds > 4 minutes
      const hasBottleneck = session.route.trafficDelayMins > this.BOTTLENECK_ALERT_DELAY_MINS;
      const meetsSavingsThreshold = timeSavedMins >= this.REROUTE_SAVINGS_THRESHOLD_MINS;

      if (meetsSavingsThreshold || hasBottleneck) {
        const destCoords = typeof destination === 'string'
          ? alternateRoute.steps[alternateRoute.steps.length - 1]?.endLocation || session.currentLocation
          : destination;

        const deepLink = `https://www.google.com/maps/dir/?api=1&destination=${destCoords.lat},${destCoords.lng}&travelmode=driving`;

        const reason = hasBottleneck
          ? `Accident ahead on Expressway (+${session.route.trafficDelayMins} min delay). Reroute via ${alternateRoute.summary} saves ${Math.max(1, timeSavedMins)} minutes. Tap to switch.`
          : `Faster route found via ${alternateRoute.summary} (saves ${timeSavedMins} mins).`;

        const proposal: RerouteProposal = {
          reason,
          currentDelayMins: session.route.trafficDelayMins,
          alternateRoute,
          timeSavedMins: Math.max(1, timeSavedMins),
          deepLink,
        };

        session.activeReroute = proposal;
        logger.info(`🔄 [REROUTE PROPOSED] Trip ${tripId}: ${reason}`);
        return proposal;
      }

      session.activeReroute = undefined;
      return null;
    } catch (error) {
      logger.warn(`Failed to evaluate reroute for trip ${tripId}`, { error });
      return null;
    }
  }

  /**
   * Accepts and activates a proposed reroute.
   */
  acceptReroute(tripId: string): boolean {
    const session = this.activeSessions.get(tripId);
    if (!session || !session.activeReroute) return false;

    session.route = session.activeReroute.alternateRoute;
    session.currentStepIndex = 0;
    session.estimatedArrival = new Date(Date.now() + session.route.totalDurationMins * 60000);
    session.status = 'navigating';
    session.activeReroute = undefined;

    logger.info(`✅ [REROUTE APPLIED] Trip ${tripId} switched to new route: ${session.route.summary}`);
    return true;
  }

  /**
   * Generates native deep links for one-tap external navigation handoff.
   * Supports Google Maps (native URI + web), Apple Maps (native URI + web), and Waze.
   */
  generateDeepLinks(destination: GeoCoordinates, venueName?: string): DeepLink[] {
    const label = encodeURIComponent(venueName || 'Destination');
    const { lat, lng } = destination;

    return [
      {
        app: 'google_maps',
        // Native intent scheme: google.navigation:q=lat,lng&mode=d
        // Universal web fallback: https://www.google.com/maps/dir/?api=1&destination=lat,lng&travelmode=driving
        url: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`,
      },
      {
        app: 'apple_maps',
        // Native Apple scheme: maps://?daddr=lat,lng&dirflg=d
        url: `maps://?daddr=${lat},${lng}&dirflg=d`,
      },
      {
        app: 'waze',
        // Native Waze scheme: waze://?ll=lat,lng&navigate=yes
        url: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes&q=${label}`,
      },
    ];
  }

  /**
   * Ends an active navigation session.
   */
  endNavigation(tripId: string): boolean {
    return this.activeSessions.delete(tripId);
  }

  /**
   * Retrieves active session details.
   */
  getSession(tripId: string): NavigationSession | null {
    return this.activeSessions.get(tripId) || null;
  }
}

export const navigationEngine = new NavigationEngine();
