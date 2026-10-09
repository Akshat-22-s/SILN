import { locationTool } from '../tools/location.tool';
import { notificationTool } from '../tools/notification.tool';
import { navigationEngine } from './navigation.engine';
import {
  GeoCoordinates,
  RerouteProposal,
  RouteInfo,
  RouteMonitorUpdate,
  TrafficCondition,
  TravelMode,
} from '../types';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

interface MonitoredTrip {
  tripId: string;
  userId: string;
  destination: GeoCoordinates | string;
  origin: GeoCoordinates | string;
  initialRoute: RouteInfo;
  mode: TravelMode;
  lastCheckedAt: Date;
}

/**
 * RouteMonitor:
 * Performs continuous 60-second checks on active navigation routes.
 * Detects bottlenecks and unexpected congestion, notifying the user
 * and proposing fast detours if delay adds > 4 minutes or saves >= 3 minutes.
 */
export class RouteMonitor {
  private monitoredTrips: Map<string, MonitoredTrip> = new Map();

  /**
   * Registers a trip for active 60-second monitoring.
   */
  startMonitoring(
    tripId: string,
    origin: GeoCoordinates | string,
    destination: GeoCoordinates | string,
    initialRoute: RouteInfo,
    mode: TravelMode = 'driving',
    userId: string = 'user_default',
  ): void {
    this.monitoredTrips.set(tripId, {
      tripId,
      userId,
      origin,
      destination,
      initialRoute,
      mode,
      lastCheckedAt: new Date(),
    });

    logger.info(`🛰️ [ROUTE MONITOR] Started continuous monitoring for trip ${tripId}`);
  }

  /**
   * Checks real-time conditions for a monitored trip.
   */
  async checkTrip(tripId: string): Promise<RouteMonitorUpdate | null> {
    const trip = this.monitoredTrips.get(tripId);
    if (!trip) return null;

    try {
      const navSession = navigationEngine.getSession(tripId);
      const currentLoc = navSession ? navSession.currentLocation : trip.origin;

      // Re-query current route conditions
      const currentRoute = await locationTool.getRoute(
        currentLoc,
        trip.destination,
        trip.mode,
      );

      const originalMins = trip.initialRoute.totalDurationMins;
      const currentMins = currentRoute.totalDurationMins;
      const delayMins = Math.max(0, currentMins - originalMins);

      // Check reroute proposal via navigationEngine
      let proposal: RerouteProposal | null = null;
      if (navSession) {
        proposal = await navigationEngine.evaluateReroute(tripId, trip.destination);
      }

      const shouldReroute = proposal !== null;

      const update: RouteMonitorUpdate = {
        tripId,
        trafficCondition: currentRoute.trafficCondition,
        currentDurationMins: currentMins,
        originalDurationMins: originalMins,
        delayMins,
        shouldReroute,
        rerouteProposal: proposal || undefined,
        checkedAt: new Date(),
      };

      // If a detour was proposed, notify user immediately
      if (proposal) {
        await notificationTool.send(
          trip.userId,
          'reroute_suggestion',
          '⚡ Detour Available',
          proposal.reason,
          {
            tripId,
            timeSavedMins: proposal.timeSavedMins,
            deepLink: proposal.deepLink,
          },
        );
      }

      trip.lastCheckedAt = new Date();
      return update;
    } catch (error) {
      logger.warn(`Failed route check for trip ${tripId}`, { error });
      return null;
    }
  }

  /**
   * Checks all actively monitored routes.
   */
  async checkAll(): Promise<RouteMonitorUpdate[]> {
    const updates: RouteMonitorUpdate[] = [];
    for (const tripId of this.monitoredTrips.keys()) {
      const update = await this.checkTrip(tripId);
      if (update) updates.push(update);
    }
    return updates;
  }

  /**
   * Stops active monitoring for a trip.
   */
  stopMonitoring(tripId: string): boolean {
    return this.monitoredTrips.delete(tripId);
  }

  /**
   * Gets list of all monitored trip IDs.
   */
  getMonitoredTripIds(): string[] {
    return Array.from(this.monitoredTrips.keys());
  }
}

export const routeMonitor = new RouteMonitor();
