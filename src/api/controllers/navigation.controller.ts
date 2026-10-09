import { Request, Response, NextFunction } from 'express';
import { navigationEngine } from '../../engine/navigation.engine';
import { routeMonitor } from '../../engine/route-monitor';
import { locationTool } from '../../tools/location.tool';
import { tripController } from './trip.controller';
import {
  ApiResponse,
  DeepLink,
  GeoCoordinates,
  NavigationSession,
  NavigationStartRequest,
  NavigationUpdate,
  RerouteProposal,
  RouteInfo,
} from '../../types';

export class NavigationController {
  /**
   * POST /api/navigation/start
   * Activates turn-by-turn vehicle guidance and 60-second congestion monitoring.
   */
  startNavigation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as NavigationStartRequest;

      if (!body.routeId || !body.currentLocation) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_REQUEST',
            message: 'routeId (or tripId) and currentLocation are required',
          },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      const tripId = body.routeId;
      const trip = tripController.getTripModel(tripId);

      let route: RouteInfo;
      let destination: GeoCoordinates | string;

      if (trip && trip.calculation && trip.calculation.route) {
        route = trip.calculation.route;
        destination = trip.destination;
      } else {
        // Fallback: compute direct route to default destination
        destination = { lat: 28.4950, lng: 77.0895 };
        route = await locationTool.getRoute(body.currentLocation, destination, 'driving');
      }

      const session = navigationEngine.startNavigation(
        tripId,
        body.currentLocation,
        route,
        trip?.userId || 'user_default',
      );

      // Start 60-second active congestion monitoring
      routeMonitor.startMonitoring(
        tripId,
        body.currentLocation,
        destination,
        route,
        route.mode,
        trip?.userId || 'user_default',
      );

      res.status(201).json({
        success: true,
        data: session,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<NavigationSession>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/navigation/:tripId/update
   * Ingests real-time GPS location updates from mobile client.
   * Advances turn maneuvers and checks if a congestion detour is recommended.
   */
  updateLocation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId;
      const { currentLocation } = req.body as { currentLocation: GeoCoordinates };

      if (!currentLocation || typeof currentLocation.lat !== 'number' || typeof currentLocation.lng !== 'number') {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_COORDINATES',
            message: 'currentLocation { lat, lng } is required',
          },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      const trip = tripController.getTripModel(tripId);
      const destination = trip ? trip.destination : { lat: 28.4950, lng: 77.0895 };

      const update = await navigationEngine.updateLocation(tripId, currentLocation, destination);

      if (!update) {
        res.status(404).json({
          success: false,
          error: { code: 'NO_ACTIVE_SESSION', message: `No active navigation session for trip ${tripId}` },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      res.json({
        success: true,
        data: update,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<NavigationUpdate>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/navigation/:tripId/reroute/evaluate
   * Triggers an explicit evaluation of alternate detours.
   */
  evaluateReroute = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId;
      const trip = tripController.getTripModel(tripId);
      const destination = trip ? trip.destination : { lat: 28.4950, lng: 77.0895 };

      const proposal = await navigationEngine.evaluateReroute(tripId, destination);

      res.json({
        success: true,
        data: proposal || { message: 'Current route remains optimal' },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/navigation/:tripId/reroute/accept
   * User accepts the suggested detour.
   */
  acceptReroute = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId;
      const accepted = navigationEngine.acceptReroute(tripId);

      if (!accepted) {
        res.status(400).json({
          success: false,
          error: { code: 'NO_PENDING_REROUTE', message: 'No active reroute proposal to accept' },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      const session = navigationEngine.getSession(tripId);

      res.json({
        success: true,
        data: session,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/navigation/:tripId/deeplinks
   * One-tap launch URLs for Google Maps, Apple Maps, and Waze.
   */
  getDeepLinks = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId;
      const trip = tripController.getTripModel(tripId);

      let destCoords: GeoCoordinates = { lat: 28.4950, lng: 77.0895 };
      let venueName = 'Destination';

      if (trip) {
        if (typeof trip.destination !== 'string') {
          destCoords = trip.destination;
        } else if (trip.event?.coordinates) {
          destCoords = trip.event.coordinates;
        }
        venueName = trip.destinationName || trip.title;
      }

      const links = navigationEngine.generateDeepLinks(destCoords, venueName);

      res.json({
        success: true,
        data: links,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<DeepLink[]>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/navigation/:tripId
   */
  getSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId;
      const session = navigationEngine.getSession(tripId);

      if (!session) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'No active navigation session found' },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      res.json({
        success: true,
        data: session,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<NavigationSession>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * DELETE /api/navigation/:tripId
   */
  endNavigation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId;
      routeMonitor.stopMonitoring(tripId);
      const deleted = navigationEngine.endNavigation(tripId);

      res.json({
        success: true,
        data: { message: deleted ? 'Navigation session ended' : 'Session was already closed' },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };
}

export const navigationController = new NavigationController();
