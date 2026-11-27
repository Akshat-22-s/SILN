import { Request, Response, NextFunction } from 'express';
import { departureEngine } from '../../engine/departure.engine';
import { calendarTool } from '../../tools/calendar.tool';
import { locationTool } from '../../tools/location.tool';
import { notificationTool } from '../../tools/notification.tool';
import { pollingScheduler } from '../../scheduler/polling.scheduler';
import {
  ApiResponse,
  CalendarEvent,
  GeoCoordinates,
  LiveActivityWidget,
  Trip,
  TripPlanRequest,
  TripPlanResponse,
  TripStatus,
  TravelMode,
} from '../../types';

export class TripController {
  private trips: Map<string, Trip> = new Map();

  /**
   * POST /api/trips/plan
   * Computes departure timetable, dynamic buffers, and notification/widget payloads.
   */
  planTrip = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body as TripPlanRequest;

      let event: CalendarEvent;

      if (body.eventId) {
        // Fetch from calendar
        const events = await calendarTool.getUpcomingEvents();
        const found = events.find((e) => e.id === body.eventId);
        if (!found) {
          res.status(404).json({
            success: false,
            error: { code: 'EVENT_NOT_FOUND', message: `Calendar event ${body.eventId} not found` },
            timestamp: new Date().toISOString(),
          } satisfies ApiResponse<never>);
          return;
        }
        event = found;
      } else {
        // Direct venue/destination provided
        const start = body.arriveBy ? new Date(body.arriveBy) : new Date(Date.now() + 45 * 60000);
        let coords: GeoCoordinates | undefined = body.destination;

        if (!coords && body.destinationAddress) {
          const geo = await locationTool.geocode(body.destinationAddress);
          coords = geo.coordinates;
        }

        event = {
          id: `evt_manual_${Date.now()}`,
          title: (body as any).title || body.destinationAddress || 'Upcoming Appointment',
          startTime: start,
          endTime: new Date(start.getTime() + 60 * 60000),
          address: body.destinationAddress,
          location: body.destinationAddress,
          coordinates: coords,
          isPhysical: true,
        };
      }

      const mode = body.mode || 'driving';
      const defaultOrigin: GeoCoordinates = { lat: 28.6139, lng: 77.2090 };

      // Calculate departure timetable
      const planResponse: TripPlanResponse = await departureEngine.planDeparture(
        event,
        defaultOrigin,
        mode,
        new Date(),
      );

      // Create persisted trip model
      const tripId = `trip_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const trip: Trip = {
        id: tripId,
        userId: 'user_default',
        title: event.title,
        event,
        origin: defaultOrigin,
        destination: event.coordinates || event.address || 'Destination',
        destinationName: event.location || event.title,
        travelMode: mode,
        targetArrivalTime: planResponse.calculation.targetArrivalTime,
        calculation: planResponse.calculation,
        status: 'upcoming',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.trips.set(tripId, trip);

      // Register with autonomous scheduler for pre-departure polling and critical nudge
      pollingScheduler.schedulePreDeparture(
        tripId,
        event,
        defaultOrigin,
        mode,
        planResponse.calculation.departureTime,
        trip.userId,
      );

      // Sync initial widget state
      notificationTool.syncLiveActivityWidget(tripId, planResponse.widget);

      res.status(201).json({
        success: true,
        data: {
          tripId,
          ...planResponse,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/trips/upcoming
   * Fetches upcoming calendar events and automatically pre-computes departure plans.
   */
  getUpcomingEvents = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await calendarTool.getUpcomingEvents();
      const physicalEvents = events.filter((e) => e.isPhysical);

      const plans: Array<{ event: CalendarEvent; plan?: TripPlanResponse }> = [];

      // Prepend user-planned custom trips
      const customTrips = Array.from(this.trips.values()).reverse();
      for (const ct of customTrips) {
        if (ct.event) {
          try {
            const plan = await departureEngine.planDeparture(ct.event, ct.origin, ct.travelMode);
            plans.push({ event: ct.event, plan });
          } catch {
            plans.push({ event: ct.event });
          }
        }
      }

      for (const ev of physicalEvents) {
        if (!plans.some((p) => p.event.id === ev.id)) {
          try {
            const plan = await departureEngine.planDeparture(ev);
            plans.push({ event: ev, plan });
          } catch {
            plans.push({ event: ev });
          }
        }
      }

      res.json({
        success: true,
        data: {
          totalEvents: plans.length,
          physicalTrips: plans,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/trips/:id
   */
  getTrip = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const trip = this.trips.get(tripId);

      if (!trip) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Trip not found' },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      res.json({
        success: true,
        data: trip,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<Trip>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/trips/:id/widget
   * Returns real-time Lock-Screen / Live Activity Widget JSON.
   */
  getLiveActivityWidget = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const widget = notificationTool.getLiveActivityWidget(tripId);

      if (!widget) {
        // Fallback to computing from trip if available
        const trip = this.trips.get(tripId);
        if (trip && trip.event) {
          const freshPlan = await departureEngine.planDeparture(trip.event, trip.origin, trip.travelMode);
          res.json({
            success: true,
            data: freshPlan.widget,
            timestamp: new Date().toISOString(),
          });
          return;
        }

        res.status(404).json({
          success: false,
          error: { code: 'WIDGET_NOT_FOUND', message: 'No active widget found for trip' },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      res.json({
        success: true,
        data: widget,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<LiveActivityWidget>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * POST /api/trips/:id/refresh
   */
  refreshTrip = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const trip = this.trips.get(tripId);

      if (!trip || !trip.event) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Trip not found' },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      const plan = await departureEngine.planDeparture(trip.event, trip.origin, trip.travelMode);
      trip.calculation = plan.calculation;
      trip.updatedAt = new Date();

      notificationTool.syncLiveActivityWidget(tripId, plan.widget);

      res.json({
        success: true,
        data: {
          trip,
          plan,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/trips/:id/status
   */
  updateStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tripId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const trip = this.trips.get(tripId);
      const { status } = req.body as { status: TripStatus };

      if (!trip) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Trip not found' },
          timestamp: new Date().toISOString(),
        } satisfies ApiResponse<never>);
        return;
      }

      trip.status = status;
      trip.updatedAt = new Date();

      res.json({
        success: true,
        data: trip,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<Trip>);
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/trips
   */
  listTrips = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      let trips = Array.from(this.trips.values());
      const statusFilter = req.query.status as TripStatus | undefined;
      if (statusFilter) {
        trips = trips.filter((t) => t.status === statusFilter);
      }

      res.json({
        success: true,
        data: trips,
        timestamp: new Date().toISOString(),
      } satisfies ApiResponse<Trip[]>);
    } catch (error) {
      next(error);
    }
  };

  getTripModel(tripId: string): Trip | undefined {
    return this.trips.get(tripId);
  }

  /**
   * POST /api/trips
   * Saves a newly created trip from the Planner into active memory and returns the plan.
   */
  createCustomTrip = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { title, destinationAddress, arriveBy, mode } = req.body;
      const start = arriveBy ? new Date(arriveBy) : new Date(Date.now() + 45 * 60000);

      const geo = await locationTool.geocode(destinationAddress || 'Cyber City, Gurugram');
      const coords = geo.coordinates;

      const event: CalendarEvent = {
        id: `evt_custom_${Date.now()}`,
        title: title || destinationAddress || 'Planned Meeting',
        startTime: start,
        endTime: new Date(start.getTime() + 60 * 60000),
        address: destinationAddress,
        location: destinationAddress,
        coordinates: coords,
        isPhysical: true,
      };

      const travelMode: TravelMode = mode || 'driving';
      const defaultOrigin: GeoCoordinates = { lat: 28.6139, lng: 77.2090 };

      const planResponse: TripPlanResponse = await departureEngine.planDeparture(
        event,
        defaultOrigin,
        travelMode,
        new Date(),
      );

      const tripId = `trip_custom_${Date.now()}`;
      const trip: Trip = {
        id: tripId,
        userId: 'user_default',
        title: event.title,
        event,
        origin: defaultOrigin,
        destination: coords,
        destinationName: destinationAddress,
        travelMode,
        targetArrivalTime: planResponse.calculation.targetArrivalTime,
        calculation: planResponse.calculation,
        status: 'upcoming',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.trips.set(tripId, trip);

      pollingScheduler.schedulePreDeparture(
        tripId,
        event,
        defaultOrigin,
        travelMode,
        planResponse.calculation.departureTime,
        trip.userId,
      );

      notificationTool.syncLiveActivityWidget(tripId, planResponse.widget);

      res.status(201).json({
        success: true,
        data: {
          tripId,
          ...planResponse,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  };
}

export const tripController = new TripController();
