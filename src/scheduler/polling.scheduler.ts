import cron from 'node-cron';
import { routeMonitor } from '../engine/route-monitor';
import { departureEngine } from '../engine/departure.engine';
import { notificationTool } from '../tools/notification.tool';
import { CalendarEvent, GeoCoordinates, TravelMode } from '../types';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [new winston.transports.Console()],
});

interface ScheduledTripPolling {
  tripId: string;
  userId: string;
  event: CalendarEvent;
  origin: GeoCoordinates | string;
  mode: TravelMode;
  departureTime: Date;
  nudgeSent: boolean;
  tasks: cron.ScheduledTask[];
}

/**
 * PollingScheduler:
 * Implements the Autonomous Trigger Rules:
 * 1. Pre-Departure Polling: Refreshes route duration at 60m, 30m, and 15m before estimated departure.
 * 2. Critical Departure Nudge: Sends high-priority push notification at T_depart - 5 minutes.
 * 3. En-route 60-second monitoring loop.
 */
export class PollingScheduler {
  private scheduledTrips: Map<string, ScheduledTripPolling> = new Map();
  private enRouteCronTask?: cron.ScheduledTask;

  /**
   * Starts the 60-second en-route congestion monitoring cron loop.
   */
  startEnRouteMonitoringLoop(): void {
    if (this.enRouteCronTask) return;

    // Runs every minute (60 seconds)
    this.enRouteCronTask = cron.schedule('* * * * *', async () => {
      try {
        const updates = await routeMonitor.checkAll();
        if (updates.length > 0) {
          logger.info(`[60s MONITOR] Checked ${updates.length} active routes for congestion`);
        }
      } catch (error) {
        logger.error('Error during 60s route monitoring', { error });
      }
    });

    logger.info('⏱️ [SCHEDULER] 60-second active route monitoring loop started');
  }

  /**
   * Registers a trip for pre-departure adaptive polling:
   * - 60m, 30m, 15m refreshes
   * - T_depart - 5m Critical Departure Nudge
   */
  schedulePreDeparture(
    tripId: string,
    event: CalendarEvent,
    origin: GeoCoordinates | string,
    mode: TravelMode,
    departureTime: Date,
    userId: string = 'user_default',
  ): void {
    // Clean up any existing schedule for this trip
    this.cancelTripPolling(tripId);

    const tasks: cron.ScheduledTask[] = [];

    // Schedule 1-minute ticker to check milestones: 60m, 30m, 15m, and T_depart - 5m
    const ticker = cron.schedule('* * * * *', async () => {
      const trip = this.scheduledTrips.get(tripId);
      if (!trip) return;

      const now = new Date();
      const minsUntilDeparture = Math.round((trip.departureTime.getTime() - now.getTime()) / 60000);

      logger.info(`[POLL TICK] Trip "${trip.event.title}": ${minsUntilDeparture} mins until departure`);

      // 1. Critical Departure Nudge: at T_depart - 5 mins
      if (minsUntilDeparture <= 5 && minsUntilDeparture >= 0 && !trip.nudgeSent) {
        logger.info(`🚨 [CRITICAL NUDGE TRIGGERED] T_depart - 5m reached for ${trip.event.title}`);
        trip.nudgeSent = true;

        const updatedPlan = await departureEngine.planDeparture(trip.event, trip.origin, trip.mode, now);
        await notificationTool.sendDepartureNudge(trip.userId, updatedPlan.notification);
        notificationTool.syncLiveActivityWidget(tripId, updatedPlan.widget);
        return;
      }

      // 2. Pre-departure refreshes at 60m, 30m, and 15m
      const isMilestone = minsUntilDeparture === 60 || minsUntilDeparture === 30 || minsUntilDeparture === 15;
      if (isMilestone) {
        logger.info(`🔄 [PRE-DEPARTURE REFRESH] ${minsUntilDeparture}m milestone reached for ${trip.event.title}`);
        const updatedPlan = await departureEngine.planDeparture(trip.event, trip.origin, trip.mode, now);
        trip.departureTime = updatedPlan.calculation.departureTime;
        notificationTool.syncLiveActivityWidget(tripId, updatedPlan.widget);
      }

      // If departure time has passed by more than 10 mins and no navigation started, stop polling
      if (minsUntilDeparture < -10) {
        logger.info(`Trip ${tripId} departure window expired. Stopping pre-departure polling.`);
        this.cancelTripPolling(tripId);
      }
    });

    tasks.push(ticker);

    this.scheduledTrips.set(tripId, {
      tripId,
      userId,
      event,
      origin,
      mode,
      departureTime,
      nudgeSent: false,
      tasks,
    });

    logger.info(`📅 [SCHEDULED] Pre-departure polling active for "${event.title}" (T_depart: ${departureTime.toISOString()})`);
  }

  /**
   * Cancels pre-departure polling for a trip.
   */
  cancelTripPolling(tripId: string): void {
    const trip = this.scheduledTrips.get(tripId);
    if (trip) {
      trip.tasks.forEach((t) => t.stop());
      this.scheduledTrips.delete(tripId);
      logger.info(`Cancelled pre-departure polling for trip ${tripId}`);
    }
  }

  /**
   * Stops all scheduled polling jobs.
   */
  stopAll(): void {
    if (this.enRouteCronTask) {
      this.enRouteCronTask.stop();
      this.enRouteCronTask = undefined;
    }
    for (const [id, trip] of this.scheduledTrips) {
      trip.tasks.forEach((t) => t.stop());
    }
    this.scheduledTrips.clear();
    logger.info('All scheduler cron jobs stopped');
  }
}

export const pollingScheduler = new PollingScheduler();
